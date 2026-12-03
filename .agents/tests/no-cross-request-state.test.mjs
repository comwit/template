import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = resolve(import.meta.dirname, '../..');
const binary = join(dirname(require.resolve('oxlint/package.json')), 'bin/oxlint');
const scaffold = join(root, '.agents/scaffolds/database/src/server/db/index.ts');
// The scaffold, plus the copy a project (or the shop/course branch) already has in src/.
const databaseModules = [scaffold, join(root, 'src/server/db/index.ts')].filter(existsSync);

function lint(t, source, path = 'src/server/db/index.ts') {
  const directory = mkdtempSync(join(tmpdir(), 'comwit request state lint '));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const config = join(directory, 'oxlint.json');
  const file = join(directory, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(config, JSON.stringify({
    categories: { correctness: 'off' },
    jsPlugins: [{ name: 'custom', specifier: join(root, 'eslint-rules/index.cjs') }],
    rules: { 'custom/no-cross-request-state': 'error' },
  }));
  writeFileSync(file, source);
  const result = spawnSync(process.execPath, [binary, '--config', config, '--format', 'json', file], { encoding: 'utf8', cwd: root });
  assert.ok(result.status === 0 || result.status === 1, result.stderr);
  const diagnostics = JSON.parse(result.stdout).diagnostics;
  assert.ok(diagnostics.every(item => item.code?.includes('no-cross-request-state')), result.stdout);
  return diagnostics.map(item => item.message);
}

const IMPORTS = `import { createClient } from "@tursodatabase/serverless/compat";
import { drizzle } from "drizzle-orm/libsql/web";
import { betterAuth } from "better-auth";
import { cache } from "react";
`;

test('the database modules in this repository pass the rule', t => {
  for (const file of databaseModules) assert.deepEqual(lint(t, readFileSync(file, 'utf8')), [], file);
});

test('rejects the client shared through drizzle that hung concurrent requests', t => {
  // The scaffold as it was before a client was opened per operation.
  const direct = lint(t, `${IMPORTS}
    const createDb = () => {
      const client = createClient({ url: "u", authToken: "t" });
      return drizzle({ client: client as unknown as never, schema: {} });
    };
    let dbInstance: ReturnType<typeof createDb> | null = null;
    export const getDb = async () => { dbInstance ??= createDb(); return dbInstance; };`);
  assert.equal(direct.length, 1);
  assert.match(direct[0], /single database client/);

  const proxied = lint(t, `${IMPORTS}
    const createDb = () => {
      const client = createClient({ url: "u" });
      const atomicClient = new Proxy(client, {});
      return drizzle({ client: atomicClient as unknown as never });
    };`);
  assert.equal(proxied.length, 1);
  assert.match(proxied[0], /single database client/);
  assert.match(lint(t, `${IMPORTS} export const db = drizzle(createClient({ url: "u" }));`).join('\n'), /single database client/);
});

test('rejects a client kept in a module-level variable, directly or through a factory', t => {
  for (const source of [
    'export const client = createClient({ url: "u" });',
    'let client: unknown = null; export function get() { client ??= createClient({ url: "u" }); return client; }',
    'let client; export function get() { if (!client) client = createClient({ url: "u" }); return client; }',
    'const open = () => createClient({ url: "u" }); let shared; export const get = () => (shared ||= open());',
    'function open() { return createClient({ url: "u" }); } export const shared = open();',
  ]) {
    const errors = lint(t, IMPORTS + source);
    assert.equal(errors.length, 1, source);
    assert.match(errors[0], /database client across requests/, source);
  }
});

test('rejects a Better Auth instance outside the request', t => {
  for (const source of [
    'export const auth = betterAuth({});',
    'let authInstance; export const getAuth = () => (authInstance ??= betterAuth({}));',
    'async function createAuth() { return betterAuth({}); } let auth; export const getAuth = async () => (auth ??= await createAuth());',
  ]) {
    const errors = lint(t, IMPORTS + source, 'src/server/auth/app.ts');
    assert.equal(errors.length, 1, source);
    assert.match(errors[0], /Better Auth instance per request/, source);
  }
  assert.deepEqual(lint(t, `${IMPORTS}
    async function createAuth() { return betterAuth({}); }
    export const getAppAuth = cache(createAuth);
    export const getAppServerSession = cache(async () => (await getAppAuth()).api.getSession({ headers: new Headers() }));`,
  'src/server/auth/app.ts'), []);
});

test('rejects promises and locks kept in module-level state', t => {
  for (const source of [
    'let ready: Promise<void> | null = null; export const wait = () => ready;',
    'const flights = new Map<string, Promise<unknown>>(); export const size = () => flights.size;',
    'const keys: Record<string, Promise<CryptoKey>> = {}; export const get = (id: string) => keys[id];',
    'async function load() { return 1; } let pending; export const get = () => (pending ??= load());',
    'const settings = fetch("https://example.test/settings").then(response => response.json()); export const get = () => settings;',
    'let mod; export const get = () => (mod ??= import("node:crypto"));',
    'let gate; export function wait() { gate = new Promise(resolve => setTimeout(resolve, 1)); return gate; }',
  ]) {
    const errors = lint(t, source, 'src/server/repository/cache.ts');
    assert.equal(errors.length, 1, source);
    assert.match(errors[0], /Promise in module-level state/, source);
  }
  const lock = lint(t, 'class AsyncLock {} const lock = new AsyncLock(); export const get = () => lock;', 'src/server/repository/lock.ts');
  assert.equal(lock.length, 1);
  assert.match(lock[0], /share a lock/);
});

test('allows per-request and per-operation objects and resolved values', t => {
  assert.deepEqual(lint(t, `${IMPORTS}
    const open = () => createClient({ url: "u" });
    export const ping = () => open().execute("select 1");
    export async function once() { const client = createClient({ url: "u" }); try { return await client.execute("select 1"); } finally { client.close(); } }
    async function load() { return 1; }
    let cached: number | null = null;
    export const get = async () => (cached ??= await load());
    export const formatter = new Intl.NumberFormat("ko-KR");
    const allowed = new Set(["a"]);
    export const has = (value: string) => allowed.has(value);
    export const memo = cache(() => new Map<string, Promise<unknown>>());`, 'src/server/repository/items.ts'), []);
});

test('applies to server code only', t => {
  const source = 'let ready: Promise<void> | null = null; export const wait = () => ready;';
  for (const path of ['src/services/app/api/items/actions/find.ts', 'src/lib/server-action/server.ts', 'src/app/api/hook/route.ts', 'src/proxy.ts']) {
    assert.equal(lint(t, source, path).length, 1, path);
  }
  for (const path of ['src/services/app/page/home/player.tsx', 'src/services/app/state/items/model.ts', 'src/lib/hooks/use-ready.ts', 'drizzle.config.ts']) {
    assert.deepEqual(lint(t, source, path), [], path);
  }
});

/** Load a database module with stubbed dependencies and count the clients it opens. */
function loadDatabaseModule(file) {
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const opened = [];
  const createClient = config => {
    const calls = [];
    const record = name => (...args) => { calls.push([name, ...args]); return Promise.resolve(name); };
    const client = { config, calls, execute: record('execute'), batch: record('batch'), migrate: record('migrate'), transaction: record('transaction'), executeMultiple: record('executeMultiple') };
    opened.push(client);
    return client;
  };
  const exports = {};
  runInNewContext(outputText, {
    exports,
    URL,
    process: { env: { DATABASE_URL: 'libsql://db.example.test', COMWIT_CLOUD_TOKEN: 'token' } },
    require(name) {
      if (name === '@tursodatabase/serverless/compat') return { createClient };
      if (name === 'drizzle-orm/libsql/web') return { drizzle: options => ({ client: options.client }) };
      assert.ok(['server-only', '@libsql/client/web', './schema'].includes(name), `unexpected import ${name}`);
      return {};
    },
  });
  return { getDb: exports.getDb, opened };
}

test('getDb reuses Drizzle and opens a database client for every operation', async () => {
  for (const file of databaseModules) {
    const { getDb, opened } = loadDatabaseModule(file);
    const db = await getDb();
    assert.equal(await getDb(), db, file);
    assert.equal(opened.length, 0, `${file}: no client may exist before an operation`);

    await Promise.all([db.client.execute('select 1'), db.client.execute({ sql: 'select ?', args: [2] })]);
    await db.client.transaction('write');
    await db.client.executeMultiple('select 1; select 2');
    await db.client.migrate([{ sql: 'select 1', args: [] }]);
    assert.equal(opened.length, 5, file);
    assert.ok(opened.every(client => client.calls.length === 1), `${file}: one client per operation`);
    assert.deepEqual(opened.map(client => client.calls[0][0]), ['execute', 'execute', 'transaction', 'executeMultiple', 'migrate']);
    assert.ok(opened.every(client => client.config.url === 'libsql://db.example.test' && client.config.authToken === 'token'));
  }
});

test('Drizzle batches ask the driver for an atomic mode and tuple rows', async () => {
  // The driver takes these options from 1.3.0; 1.2.x ignores them and drops bound arguments.
  const range = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).dependencies['@tursodatabase/serverless'];
  const [major, minor] = range.replace(/^[^0-9]*/, '').split('.').map(Number);
  assert.ok(major > 1 || (major === 1 && minor >= 3), `@tursodatabase/serverless ${range} allows a driver without raw batch rows`);
  // Without raw rows the compatibility driver returns objects and db.batch() maps every row to {}.
  for (const file of databaseModules) {
    const { getDb, opened } = loadDatabaseModule(file);
    const statements = [{ sql: 'select 1', args: [] }];
    await (await getDb()).client.batch(statements);
    assert.deepEqual(JSON.parse(JSON.stringify(opened[0].calls)), [['batch', statements, { mode: 'immediate', raw: true }]], file);
  }
});
