/**
 * Server code must not keep request-bound objects in module-level state.
 *
 * The workerd runtime runs many requests in one isolate and cancels a request that
 * waits on a promise another request created ("code had hung"). A database client
 * queues calls behind its own lock, so one client shared by concurrent requests
 * fails some of them and can stall every later query. The same holds for a shared
 * Better Auth instance, a cached Promise and a lock.
 *
 * Reported in server files (src/server, src/services/<service>/api, src/lib/server-action,
 * src/app route handlers, src/proxy.ts, src/instrumentation.ts):
 *   - a database client created at module scope, stored in a module-level variable,
 *     or handed to drizzle() as its single client
 *   - a Better Auth instance created at module scope or stored in a module-level variable
 *   - a Promise kept in a module-level variable (by type or by value)
 *   - a lock created at module scope
 */

const SERVER_FILE = /(^|\/)src\/(server\/|services\/[^/]+\/api\/|lib\/server-action\/|proxy\.ts$|instrumentation\.ts$|app\/.*\/route\.tsx?$)/;
const CLIENT_SOURCES = /^(@tursodatabase\/|@libsql\/)/;
const CLIENT_FACTORIES = new Set(['createClient', 'connect']);
const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const WRAPPERS = new Set([
  'AwaitExpression', 'TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression',
  'TSTypeAssertion', 'ParenthesizedExpression',
]);
const LOCK_NAME = /(Lock|Mutex|Semaphore)$/;

/** Strip await, TypeScript casts and parentheses. */
function unwrap(node) {
  let current = node;
  while (current && WRAPPERS.has(current.type)) current = current.argument ?? current.expression;
  return current;
}

/** Every value an expression can produce through `??`, `||`, `&&` and `?:`. */
function outcomes(node) {
  const current = unwrap(node);
  if (!current) return [];
  if (current.type === 'LogicalExpression') return [...outcomes(current.left), ...outcomes(current.right)];
  if (current.type === 'ConditionalExpression') return [...outcomes(current.consequent), ...outcomes(current.alternate)];
  return [current];
}

function atModuleScope(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (FUNCTIONS.has(parent.type)) return false;
    // Instance fields run per construction; static fields run once when the module loads.
    if (parent.type === 'PropertyDefinition' && !parent.static) return false;
  }
  return true;
}

function mentionsPromiseType(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 12) return false;
  if (Array.isArray(node)) return node.some(item => mentionsPromiseType(item, depth + 1));
  if (node.type === 'TSTypeReference' && node.typeName?.type === 'Identifier' &&
      (node.typeName.name === 'Promise' || node.typeName.name === 'PromiseLike')) return true;
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || !value || typeof value !== 'object') continue;
    if (mentionsPromiseType(value, depth + 1)) return true;
  }
  return false;
}

module.exports = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      sharedClient: 'Do not keep a database client across requests. Open one per operation as src/server/db/index.ts does (`const open = () => createClient(config)`); a client shared by concurrent requests fails them on the workerd runtime.',
      drizzleClient: 'Do not hand drizzle() a single database client. Pass a wrapper that opens a client per operation (see src/server/db/index.ts); a client shared by concurrent requests fails them on the workerd runtime.',
      sharedAuth: 'Create the Better Auth instance per request with React cache(createAuth). Never create it at module scope or store it in a module-level variable.',
      sharedPromise: 'Do not keep a Promise in module-level state. A request that waits on a promise another request created is cancelled on the workerd runtime; store the resolved value, or create the promise per request.',
      sharedLock: 'Do not share a lock between requests. A request queued behind another request is cancelled on the workerd runtime.',
    },
  },
  create(context) {
    const filename = (context.filename || context.getFilename()).replace(/\\/g, '/');
    if (!SERVER_FILE.test(filename)) return {};

    const clientFactories = new Set(); // local names of createClient / connect, and functions returning one
    const authFactories = new Set();   // local names of betterAuth, and functions returning one
    const drizzleNames = new Set();
    const asyncFunctions = new Set();
    const clientVariables = new Set(); // variables bound to one client object
    const moduleBindings = new Set();

    const callsOneOf = (node, names) =>
      node?.type === 'CallExpression' && node.callee.type === 'Identifier' && names.has(node.callee.name);

    /** One client object: a factory call, a variable holding one, or a Proxy around either. */
    function isClient(node) {
      const current = unwrap(node);
      if (!current) return false;
      if (callsOneOf(current, clientFactories)) return true;
      if (current.type === 'Identifier') return clientVariables.has(current.name);
      return current.type === 'NewExpression' && current.callee.type === 'Identifier' &&
        current.callee.name === 'Proxy' && isClient(current.arguments[0]);
    }

    const isAuth = node => callsOneOf(unwrap(node), authFactories);

    /** A pending promise: not awaited, so the variable holds the promise itself. */
    function isPromise(node) {
      let current = node;
      while (current && WRAPPERS.has(current.type)) {
        if (current.type === 'AwaitExpression') return false;
        current = current.expression;
      }
      if (!current) return false;
      if (current.type === 'ImportExpression') return true;
      if (current.type === 'NewExpression') {
        return current.callee.type === 'Identifier' && current.callee.name === 'Promise';
      }
      if (current.type !== 'CallExpression') return false;
      const callee = current.callee;
      if (callee.type === 'Identifier') return callee.name === 'fetch' || asyncFunctions.has(callee.name);
      if (callee.type !== 'MemberExpression' || callee.property.type !== 'Identifier') return false;
      if (['then', 'catch', 'finally'].includes(callee.property.name)) return true;
      return callee.object.type === 'Identifier' && callee.object.name === 'Promise';
    }

    /** Report what a module-level variable would hold. */
    function checkStored(value, reportNode) {
      for (const outcome of outcomes(value)) {
        if (isClient(outcome)) context.report({ node: reportNode, messageId: 'sharedClient' });
        else if (isAuth(outcome)) context.report({ node: reportNode, messageId: 'sharedAuth' });
      }
      const parts = unwrap(value)?.type === 'LogicalExpression' || unwrap(value)?.type === 'ConditionalExpression'
        ? splitKeepingAwait(value)
        : [value];
      if (parts.some(isPromise)) context.report({ node: reportNode, messageId: 'sharedPromise' });
    }

    /** Like outcomes(), but keeps each branch's own await so `x ??= await load()` stays allowed. */
    function splitKeepingAwait(node) {
      let current = node;
      while (current && WRAPPERS.has(current.type) && current.type !== 'AwaitExpression') current = current.expression;
      if (!current) return [];
      if (current.type === 'AwaitExpression') return [current];
      if (current.type === 'LogicalExpression') return [...splitKeepingAwait(current.left), ...splitKeepingAwait(current.right)];
      if (current.type === 'ConditionalExpression') return [...splitKeepingAwait(current.consequent), ...splitKeepingAwait(current.alternate)];
      return [current];
    }

    /** Remember functions that return a client or an auth instance, so storing their result is caught. */
    function learnFactory(name, fn) {
      if (!name || !fn || !FUNCTIONS.has(fn.type)) return;
      if (fn.async) asyncFunctions.add(name);
      const returned = [];
      if (fn.body.type !== 'BlockStatement') returned.push(fn.body);
      else collectReturns(fn.body, returned);
      if (returned.some(isClient)) clientFactories.add(name);
      if (returned.some(isAuth)) authFactories.add(name);
    }

    function collectReturns(node, out, depth = 0) {
      if (!node || typeof node !== 'object' || depth > 40) return;
      if (Array.isArray(node)) { for (const item of node) collectReturns(item, out, depth + 1); return; }
      if (FUNCTIONS.has(node.type)) return;
      if (node.type === 'ReturnStatement') { if (node.argument) out.push(node.argument); return; }
      for (const [key, value] of Object.entries(node)) {
        if (key !== 'parent' && value && typeof value === 'object') collectReturns(value, out, depth + 1);
      }
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        for (const specifier of node.specifiers) {
          if (specifier.type !== 'ImportSpecifier') continue;
          const imported = specifier.imported.name ?? specifier.imported.value;
          if (CLIENT_SOURCES.test(source) && CLIENT_FACTORIES.has(imported)) clientFactories.add(specifier.local.name);
          if (source === 'better-auth' && imported === 'betterAuth') authFactories.add(specifier.local.name);
          if (source.startsWith('drizzle-orm/') && imported === 'drizzle') drizzleNames.add(specifier.local.name);
        }
      },
      FunctionDeclaration(node) {
        learnFactory(node.id?.name, node);
      },
      VariableDeclarator(node) {
        const name = node.id.type === 'Identifier' ? node.id.name : null;
        learnFactory(name, node.init);
        if (name && isClient(node.init)) clientVariables.add(name);
        if (!atModuleScope(node)) return;
        if (name) moduleBindings.add(name);
        if (mentionsPromiseType(node.id.typeAnnotation) ||
            (unwrap(node.init)?.type === 'NewExpression' &&
              mentionsPromiseType(unwrap(node.init).typeArguments ?? unwrap(node.init).typeParameters))) {
          context.report({ node, messageId: 'sharedPromise' });
          return;
        }
        if (node.init && !FUNCTIONS.has(node.init.type)) checkStored(node.init, node);
      },
      AssignmentExpression(node) {
        if (node.left.type !== 'Identifier' || !moduleBindings.has(node.left.name)) return;
        checkStored(node.right, node);
      },
      CallExpression(node) {
        if (atModuleScope(node) && node.parent.type === 'ExpressionStatement' && callsOneOf(node, authFactories)) {
          context.report({ node, messageId: 'sharedAuth' });
        }
        if (!callsOneOf(node, drizzleNames)) return;
        const [first] = node.arguments;
        const client = first?.type === 'ObjectExpression'
          ? first.properties.find(property => property.type === 'Property' &&
              (property.key.name ?? property.key.value) === 'client')?.value
          : first;
        if (isClient(client)) context.report({ node, messageId: 'drizzleClient' });
      },
      NewExpression(node) {
        if (atModuleScope(node) && node.callee.type === 'Identifier' && LOCK_NAME.test(node.callee.name)) {
          context.report({ node, messageId: 'sharedLock' });
        }
      },
    };
  },
};
