/**
 * End-to-end tests of the built CLI (dist/index.js). Run `npm run build` first.
 * Nothing is installed and no network is used (`--no-install`).
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

// compiled to .test-build/test/cli.test.js
const root = path.resolve(__dirname, "..", "..");
const cli = path.join(root, "dist", "index.js");

function run(args: string[], cwd: string) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, CI: "1", npm_config_user_agent: "" },
  });
}

function tmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "cnia-test-"));
}

test("dist/index.js exists (run `npm run build` first)", () => {
  assert.ok(fs.existsSync(cli), "dist/index.js not found. Run `npm run build` first.");
});

test("every template is generated correctly (scripts/smoke.mjs)", () => {
  execFileSync(process.execPath, [path.join(root, "scripts", "smoke.mjs"), tmpDir()], { stdio: "pipe" });
});

test("--version prints the package version", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const r = run(["--version"], tmpDir());
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), pkg.version);
});

const rejected: Array<[string, string[], RegExp]> = [
  ["a path as project name", ["../escape", "--yes", "--no-install"], /can only contain/],
  ["an unknown template", ["bot", "--template", "nope", "--yes", "--no-install"], /Unknown template 'nope'/],
  ["an unknown package manager", ["bot", "-p", "bun", "--yes", "--no-install"], /Unknown package manager 'bun'/],
  ["--yes without a project name", ["--yes", "--no-install"], /project name is required/],
];

for (const [what, args, message] of rejected) {
  test(`rejects ${what} without creating anything`, () => {
    // a private parent, so "../escape" would land inside it and can be checked
    const parent = tmpDir();
    const cwd = path.join(parent, "work");
    fs.mkdirSync(cwd);
    const r = run(args, cwd);
    assert.equal(r.status, 1);
    assert.match(r.stderr, message);
    assert.deepEqual(fs.readdirSync(cwd), []);
    assert.deepEqual(fs.readdirSync(parent), ["work"]);
  });
}

test("--yes refuses to overwrite an existing directory", () => {
  const cwd = tmpDir();
  fs.mkdirSync(path.join(cwd, "bot"));
  fs.writeFileSync(path.join(cwd, "bot", "keep.txt"), "x");
  const r = run(["bot", "--yes", "--no-install"], cwd);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /already exists/);
  assert.deepEqual(fs.readdirSync(path.join(cwd, "bot")), ["keep.txt"]);
});

test("values from the command line are written into package.json", () => {
  const cwd = tmpDir();
  const r = run(["bot", "--yes", "--no-install", "-p", "pnpm", "-d", 'say "hi" $&', "-a", "Me"], cwd);
  assert.equal(r.status, 0, r.stderr);
  const pkg = JSON.parse(fs.readFileSync(path.join(cwd, "bot", "package.json"), "utf8"));
  assert.equal(pkg.name, "bot");
  assert.equal(pkg.description, 'say "hi" $&');
  assert.equal(pkg.author, "Me");
  assert.match(r.stdout, /pnpm/);
});
