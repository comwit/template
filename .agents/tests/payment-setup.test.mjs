import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  cpSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
const require = createRequire(import.meta.url);
const ts = require("typescript");
const root = fileURLToPath(new URL("../../", import.meta.url));
const skill = path.join(root, ".agents/skills/payment-setup");
const read = (p) => readFileSync(p, "utf8");
function fixture(t) {
  const dir = mkdtempSync(path.join(tmpdir(), "payment-setup-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(path.join(dir, "src/server"), { recursive: true });
  writeFileSync(
    path.join(dir, "src/server/config.ts"),
    'import "server-only";\nexport const config = {\n  get APP_URL() { return process.env.APP_URL; },\n} as const;\n',
  );
  writeFileSync(path.join(dir, "package.json"), '{"dependencies":{}}\n');
  writeFileSync(
    path.join(dir, "AGENTS.md"),
    "# Project\nUnrelated instructions stay.\n",
  );
  return dir;
}
function install(dir) {
  const result = spawnSync(
    process.execPath,
    [path.join(skill, "scripts/install.mjs")],
    { cwd: dir, encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
}
function load(source, imports = {}, env = {}) {
  const exports = {};
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  runInNewContext(outputText, {
    exports,
    process: { env },
    URL,
    Buffer,
    AbortSignal,
    fetch: (...args) => imports.fetch(...args),
    require(name) {
      if (name === "server-only") return {};
      assert.ok(name in imports, name);
      return imports[name];
    },
  });
  return exports;
}
test("payment install resumes without duplicates, preserves edits and removes only installation resources", (t) => {
  const dir = fixture(t);
  install(dir);
  const p = (rel) => path.join(dir, rel);
  const config = read(p("src/server/config.ts"));
  assert.equal((config.match(/get APP_URL/g) ?? []).length, 1);
  const env = {};
  const { config: settings } = load(config, {}, env);
  assert.equal(settings.PAYMENT_MODE, "test");
  assert.ok(settings.TOSS_CLIENT_KEY.includes("_docs_"));
  assert.ok(settings.TOSS_SECRET_KEY.includes("NOT_CONFIGURED"));
  env.PAYMENT_MODE = "live";
  assert.equal(settings.TOSS_CLIENT_KEY, undefined);
  assert.equal(settings.TOSS_SECRET_KEY, undefined);
  env.TOSS_CLIENT_KEY = "live_gck_fixture_only";
  assert.ok(settings.TOSS_CLIENT_KEY === env.TOSS_CLIENT_KEY);
  const widget = p("src/lib/payment-widget/index.tsx");
  writeFileSync(widget, read(widget) + "\n// consumer change\n");
  rmSync(p("src/lib/payment-widget/types.ts"));
  install(dir);
  assert.ok(read(widget).endsWith("// consumer change\n"));
  assert.ok(existsSync(p("src/lib/payment-widget/types.ts")));
  assert.equal(read(p("src/server/config.ts")), config);
  assert.equal(
    (read(p("AGENTS.md")).match(/<!-- comwit:payment-setup -->/g) ?? []).length,
    1,
  );
  assert.equal(
    (read(p(".env.example")).match(/^TOSS_CLIENT_KEY=/gm) ?? []).length,
    1,
  );
  cpSync(skill, p(".agents/skills/payment-setup"), { recursive: true });
  cpSync(
    path.join(root, ".claude/skills/payment-setup"),
    p(".claude/skills/payment-setup"),
    { recursive: true },
  );
  const clean = spawnSync(
    process.execPath,
    [path.join(root, ".agents/scripts/cleanup-skill.mjs"), "payment-setup"],
    { cwd: dir, encoding: "utf8" },
  );
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(existsSync(p(".agents/skills/payment-setup")), false);
  assert.equal(existsSync(p(".claude/skills/payment-setup")), false);
  assert.ok(existsSync(widget));
  assert.ok(read(p("AGENTS.md")).includes("Payment continuation"));
  assert.ok(existsSync(p(".agents/payment-setup.json")));
});
test("first install refuses conflicting consumer code before changing config or dependencies", (t) => {
  const dir = fixture(t);
  mkdirSync(path.join(dir, "src/lib/payment-widget"), { recursive: true });
  writeFileSync(
    path.join(dir, "src/lib/payment-widget/types.ts"),
    "// existing provider\n",
  );
  const before = read(path.join(dir, "src/server/config.ts"));
  const result = spawnSync(
    process.execPath,
    [path.join(skill, "scripts/install.mjs")],
    { cwd: dir, encoding: "utf8" },
  );
  assert.notEqual(result.status, 0);
  assert.equal(read(path.join(dir, "src/server/config.ts")), before);
  assert.equal(read(path.join(dir, "package.json")), '{"dependencies":{}}\n');
  assert.equal(existsSync(path.join(dir, ".agents/payment-setup.json")), false);
});
const policy = load(
  read(path.join(skill, "assets/src/server/toss/policy.ts.ref")),
);
const valid = {
  PAYMENT_MODE: "test",
  TOSS_CLIENT_KEY: "test_gck_fixture_only",
  TOSS_SECRET_KEY: "test_gsk_fixture_only",
  TOSS_MID: "fixture-merchant",
  APP_URL: "http://localhost:3000",
};
test("readiness separates preview from approval and rejects missing, placeholder, wrong-family and mixed keys", () => {
  assert.equal(policy.paymentReadiness(valid).approvalReady, true);
  for (const patch of [
    { TOSS_SECRET_KEY: undefined },
    { TOSS_MID: "" },
    { APP_URL: "" },
    { TOSS_CLIENT_KEY: "test_gck_docs_public_example" },
    { TOSS_SECRET_KEY: "TOSS_SECRET_KEY_NOT_CONFIGURED" },
    { TOSS_MID: "TOSS_MID_NOT_CONFIGURED" },
    { PAYMENT_MODE: "invalid" },
    { TOSS_CLIENT_KEY: "test_ck_fixture_only" },
    { TOSS_SECRET_KEY: "test_sk_fixture_only" },
    { TOSS_SECRET_KEY: "live_gsk_fixture_only" },
    { PAYMENT_MODE: "live" },
  ])
    assert.equal(
      policy.paymentReadiness({ ...valid, ...patch }).approvalReady,
      false,
    );
  assert.equal(
    policy.paymentReadiness({ ...valid, TOSS_SECRET_KEY: undefined })
      .previewAvailable,
    true,
  );
  assert.equal(
    policy.paymentReadiness({ ...valid, PAYMENT_MODE: "live" })
      .previewAvailable,
    false,
  );
});
test("server confirmation never calls the provider for incomplete settings or changed order totals", async () => {
  let calls = 0;
  const config = { ...valid };
  const module = load(
    read(path.join(skill, "assets/src/server/toss/index.ts.ref")),
    {
      "@/server/config": { config },
      "./policy": policy,
      fetch: async () => {
        calls++;
        return {
          ok: true,
          json: async () => ({ status: "DONE", mId: "wrong-merchant" }),
        };
      },
    },
  );
  const order = {
    orderId: "order-example",
    amount: 10000,
    mode: "test",
    idempotencyKey: "request-example",
  };
  const input = {
    orderId: order.orderId,
    amount: order.amount,
    paymentKey: "fixture-payment",
  };
  config.TOSS_SECRET_KEY = undefined;
  await assert.rejects(
    module.confirmTossPayment(input, order),
    /PAYMENT_NOT_CONFIGURED/,
  );
  assert.equal(calls, 0);
  config.TOSS_SECRET_KEY = valid.TOSS_SECRET_KEY;
  await assert.rejects(
    module.confirmTossPayment({ ...input, amount: 1 }, order),
    /PAYMENT_ORDER_MISMATCH/,
  );
  assert.equal(calls, 0);
  await assert.rejects(
    module.confirmTossPayment(input, order),
    /PAYMENT_RESPONSE_MISMATCH/,
  );
  assert.equal(calls, 1);
});
