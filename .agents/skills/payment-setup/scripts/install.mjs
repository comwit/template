#!/usr/bin/env node
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(process.cwd());
const assets = fileURLToPath(new URL("../assets/", import.meta.url));
const read = (p) => readFileSync(p, "utf8");
const manifestPath = path.join(root, ".agents/payment-setup.json");
const previous = existsSync(manifestPath)
  ? JSON.parse(read(manifestPath))
  : null;
const edits = [];
const installedFiles = [];
function plan(relative, content) {
  const target = path.join(root, relative);
  if (existsSync(target) && read(target) === content) return;
  edits.push([target, content]);
}
function copy(directory, relative = "") {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const from = path.join(directory, entry.name);
    const destination = path.join(relative, entry.name);
    if (entry.isDirectory()) copy(from, destination);
    else {
      const target = destination.replace(/\.ref$/, "");
      installedFiles.push(target);
      const existing = path.join(root, target);
      // Resume keeps consumer edits; first install refuses to overwrite existing payment code.
      if (existsSync(existing) && read(existing) !== read(from)) {
        if (previous?.version === 1 && previous.files.includes(target))
          continue;
        throw new Error(`Existing payment file needs review: ${target}`);
      }
      plan(target, read(from));
    }
  }
}
copy(path.join(assets, "src"), "src");
const configPath = path.join(root, "src/server/config.ts");
let config = read(configPath);
if (!config.includes("export const config = {"))
  throw new Error(
    "Unsupported config structure; adapt getters manually before installing.",
  );
const snippets = [
  ...read(path.join(assets, "config-getters.ts.ref")).matchAll(
    /  get (\w+)\(\) \{[\s\S]*?\n  \},/g,
  ),
];
for (const [snippet, name] of snippets) {
  const pattern = new RegExp(`  get ${name}\\(\\) \\{[\\s\\S]*?\\n  \\},`);
  const existing = config.match(pattern)?.[0];
  if (!existing && new RegExp(`\\b(?:get\\s+)?${name}\\s*[:(]`).test(config))
    continue;
  if (!existing)
    config = config.replace(
      "export const config = {",
      "export const config = {\n" + snippet,
    );
  else if (
    /^TOSS_/.test(name) &&
    existing.trim() === `get ${name}() {\n    return process.env.${name};\n  },`
  )
    config = config.replace(pattern, snippet);
  // Existing custom getters and APP_URL derivation belong to the consumer.
}
plan("src/server/config.ts", config);
const packagePath = path.join(root, "package.json");
const pkg = JSON.parse(read(packagePath));
pkg.dependencies ??= {};
pkg.dependencies["@tosspayments/tosspayments-sdk"] ??= "2.9.0";
plan("package.json", JSON.stringify(pkg, null, 2) + "\n");
const instructionsPath = path.join(root, "AGENTS.md");
const instructions = existsSync(instructionsPath) ? read(instructionsPath) : "";
const guidance = read(path.join(assets, "payment-guidance.md.ref"));
if (!instructions.includes("<!-- comwit:payment-setup -->"))
  plan("AGENTS.md", instructions.trimEnd() + "\n\n" + guidance);
const envPath = path.join(root, ".env.example");
let example = existsSync(envPath) ? read(envPath) : "";
for (const [key, value] of Object.entries({
  PAYMENT_MODE: "test",
  TOSS_CLIENT_KEY: "",
  TOSS_SECRET_KEY: "",
  TOSS_MID: "",
  APP_URL: "",
})) {
  if (!new RegExp(`^${key}=`, "m").test(example))
    example += `\n${key}=${value}\n`;
}
plan(".env.example", example);
// Preflight completes before any write. Never run package hooks, servers or external calls.
const files = installedFiles;
for (const [target, content] of edits) {
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}
mkdirSync(path.dirname(manifestPath), { recursive: true });
writeFileSync(
  manifestPath,
  JSON.stringify({ version: 1, files }, null, 2) + "\n",
);
console.log(
  "Payment helpers installed. Wire the repository and checkout before cleanup. No credentials or external services were used.",
);
