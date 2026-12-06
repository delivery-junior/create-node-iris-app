#!/usr/bin/env node
// Smoke test: run the built CLI non-interactively for every template and
// check the generated project. Does not install dependencies or start a bot.
//
// Usage: node scripts/smoke.mjs [workDir]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "dist", "index.js");
const templates = fs.readdirSync(path.join(root, "templates"));
const workDir = process.argv[2] ? path.resolve(process.argv[2]) : fs.mkdtempSync(path.join(os.tmpdir(), "cnia-smoke-"));
fs.mkdirSync(workDir, { recursive: true });

if (!fs.existsSync(cli)) {
  console.error("dist/index.js not found. Run `npm run build` first.");
  process.exit(1);
}

let failed = false;
const fail = (msg) => {
  console.error(`  FAIL ${msg}`);
  failed = true;
};

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

for (const template of templates) {
  const name = `smoke-${template}`;
  const target = path.join(workDir, name);
  fs.rmSync(target, { recursive: true, force: true });
  console.log(`> ${template}`);

  execFileSync(
    process.execPath,
    [cli, name, "--template", template, "--yes", "--no-install", "-p", "npm", "-d", "smoke test"],
    { cwd: workDir, stdio: "inherit", env: { ...process.env, CI: "1" } },
  );

  for (const f of [
    "package.json",
    "tsconfig.json",
    ".env",
    ".env.example",
    ".gitignore",
    "README.md",
    "src/index.ts",
    "src/app.ts",
  ]) {
    if (!fs.existsSync(path.join(target, f))) fail(`${template}: missing ${f}`);
  }
  if (fs.existsSync(path.join(target, "_gitignore"))) fail(`${template}: _gitignore not renamed`);

  const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
  if (pkg.name !== name) fail(`${template}: package name is ${pkg.name}`);
  const iris = pkg.dependencies?.["@delivery-junior/node-iris"];
  if (!iris || iris.includes("{{")) fail(`${template}: bad @delivery-junior/node-iris version ${iris}`);

  for (const file of walk(target)) {
    const text = fs.readFileSync(file, "utf8");
    if (/\{\{[A-Z_]+\}\}/.test(text)) fail(`${template}: unreplaced placeholder in ${path.relative(target, file)}`);
    for (const m of text.matchAll(/@[a-z0-9-]+\/node-iris\b/g)) {
      if (m[0] !== "@delivery-junior/node-iris") {
        fail(`${template}: unexpected package ${m[0]} in ${path.relative(target, file)}`);
      }
    }
  }
  console.log(`  ok ${target}`);
}

if (failed) process.exit(1);
console.log("smoke test passed");
