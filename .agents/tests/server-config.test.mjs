import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(
  new URL("../../src/server/config.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
  },
});

function loadConfig(env = {}) {
  const exports = {};
  runInNewContext(outputText, {
    exports,
    process: { env },
    require(name) {
      if (name === "@/lib/shop-info") return { shopInfo: { name: "Shop" } };
      assert.equal(name, "server-only");
      return {};
    },
  });
  return { env, ...exports };
}

test("server settings observe late injection, rotation and removal without reimporting", () => {
  const { env, config, requireServerConfig } = loadConfig();
  for (const key of [
    "COMWIT_PROJECT",
    "COMWIT_APP",
    "COMWIT_DATABASE_ID",
    "DATABASE_URL",
    "COMWIT_STORAGE_ID",
    "COMWIT_STORAGE_ENDPOINT",
    "COMWIT_STORAGE_BUCKET",
    "COMWIT_STORAGE_PUBLIC_BASE_URL",
    "COMWIT_CLOUD_TOKEN",
  ]) {
    assert.equal(config[key], undefined);
    env[key] = `${key}-first`;
    assert.equal(config[key], `${key}-first`);
    assert.equal(requireServerConfig(key), `${key}-first`);
    env[key] = `${key}-rotated`;
    assert.equal(config[key], `${key}-rotated`);
    assert.equal(requireServerConfig(key), `${key}-rotated`);
    delete env[key];
    assert.equal(config[key], undefined);
    assert.throws(() => requireServerConfig(key), {
      message: `Required server configuration is missing: ${key}`,
    });
  }
});

test("NODE_ENV fallback and derived SITE_URL are recalculated on access", () => {
  const { env, config } = loadConfig();
  assert.equal(config.NODE_ENV, "production");
  assert.equal(config.SITE_URL, undefined);
  env.NODE_ENV = "development";
  env.COMWIT_APP = "svc_first";
  assert.equal(config.NODE_ENV, "development");
  assert.equal(config.SITE_URL, "https://first.app.comwit.link");
  env.COMWIT_APP = "second";
  assert.equal(config.SITE_URL, "https://second.app.comwit.link");
  env.COMWIT_APP = "";
  assert.equal(config.SITE_URL, undefined);
  delete env.NODE_ENV;
  assert.equal(config.NODE_ENV, "production");
});

test("required settings reject blank values without exposing credentials", () => {
  const { env, requireServerConfig } = loadConfig({
    COMWIT_CLOUD_TOKEN: "fixture-secret",
  });
  assert.equal(requireServerConfig("COMWIT_CLOUD_TOKEN"), "fixture-secret");
  env.COMWIT_CLOUD_TOKEN = "  ";
  assert.throws(() => requireServerConfig("COMWIT_CLOUD_TOKEN"), {
    message: "Required server configuration is missing: COMWIT_CLOUD_TOKEN",
  });
});

test("commerce and auth settings read late bindings and keep storefront URL overrides", () => {
  const { env, config } = loadConfig();
  assert.equal(config.SHOP_SHIPPING_FEE, "3000");
  for (const key of [
    "APP_AUTH_SECRET",
    "ADMIN_AUTH_SECRET",
    "COMMERCE_CRON_SECRET",
  ]) {
    assert.equal(config[key], undefined);
    env[key] = "fixture-value";
    assert.equal(config[key], "fixture-value");
    delete env[key];
    assert.equal(config[key], undefined);
  }
  env.SHOP_SHIPPING_FEE = "5000";
  assert.equal(config.SHOP_SHIPPING_FEE, "5000");
  env.APP_URL = "https://shop.example.test";
  assert.equal(config.SITE_URL, env.APP_URL);
  env.SITE_URL = "https://store.example.test";
  assert.equal(config.SITE_URL, env.SITE_URL);
});

test("payment defaults are preview-only and never survive a live-mode switch", () => {
  const { env, config } = loadConfig();
  assert.equal(config.PAYMENT_MODE, "test");
  assert.ok(config.TOSS_CLIENT_KEY.includes("_docs_"));
  assert.ok(config.TOSS_SECRET_KEY.includes("NOT_CONFIGURED"));
  assert.ok(config.TOSS_MID.includes("NOT_CONFIGURED"));
  env.TOSS_CLIENT_KEY = "test_gck_fixture_only";
  assert.ok(config.TOSS_CLIENT_KEY === env.TOSS_CLIENT_KEY);
  delete env.TOSS_CLIENT_KEY;
  env.PAYMENT_MODE = "live";
  for (const key of ["TOSS_CLIENT_KEY", "TOSS_SECRET_KEY", "TOSS_MID"])
    assert.equal(config[key], undefined);
  env.TOSS_SECRET_KEY = "live_gsk_fixture_only";
  assert.ok(config.TOSS_SECRET_KEY === env.TOSS_SECRET_KEY);
  delete env.TOSS_SECRET_KEY;
  assert.equal(config.TOSS_SECRET_KEY, undefined);
});
