import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
const require = createRequire(import.meta.url);
const scripts = {
  "admin:create": "scripts/provision-admin.ts",
  "seed:catalog": "scripts/seed/index.ts",
};
const name = process.argv[2];
const entry = scripts[name];
if (!entry) throw new Error("Unknown server script");
mkdirSync(".agents/state/runners", { recursive: true });
const outfile = `.agents/state/runners/${name.replace(":", "-")}.mjs`;
await build({
  entryPoints: [entry],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  // Next's entry points are CommonJS, so the ESM runner needs a require of its own.
  banner: {
    js: 'import { createRequire as makeRequire } from "node:module"; const require = makeRequire(import.meta.url);',
  },
  alias: {
    "server-only": require.resolve("next/dist/compiled/server-only/empty.js"),
    "next/server": require.resolve("next/server"),
    "next/headers": require.resolve("next/headers"),
  },
});
const result = spawnSync(process.execPath, ["--env-file=.env", outfile], {
  stdio: "inherit",
});
process.exitCode = result.status ?? 1;
