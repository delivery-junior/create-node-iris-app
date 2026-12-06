/**
 * Property-based tests (fast-check) for the CLI's input handling.
 * On failure fast-check prints the smallest counterexample and the seed to replay it.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import fc from "fast-check";
import {
  detectPackageManager,
  fileIn,
  PACKAGE_MANAGERS,
  parsePackageManager,
  renderTemplate,
  resolveProjectDir,
  validateProjectName,
} from "../src/util";

const ROOT = path.resolve(__dirname, "..", "..");
const ALLOWED = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_";

/** Any string, including path separators, dots, whitespace and non-BMP characters. */
const anyString = fc.oneof(
  fc.string({ unit: "binary", maxLength: 30 }),
  fc.string({ unit: fc.constantFrom("a", "-", "_", ".", "/", "\\", " ", ":", "\0"), maxLength: 12 }),
);

test("validateProjectName: an accepted name is always a single, direct child directory of cwd", () => {
  const cwd = path.resolve("/work/dir");
  fc.assert(
    fc.property(anyString, (name) => {
      if (validateProjectName(name) !== true) return;
      const target = path.resolve(cwd, name);
      assert.equal(path.dirname(target), cwd);
      assert.equal(path.basename(target), name);
      assert.notEqual(name, ".");
      assert.notEqual(name, "..");
    }),
  );
});

test("validateProjectName: accepts exactly the non-empty names made of letters, digits, '-' and '_'", () => {
  fc.assert(
    fc.property(fc.string({ unit: fc.constantFrom(...ALLOWED), minLength: 1, maxLength: 40 }), (name) => {
      assert.equal(validateProjectName(name), true);
    }),
  );
  fc.assert(
    fc.property(anyString, (name) => {
      const expected = name.length > 0 && [...name].every((c) => ALLOWED.includes(c));
      const result = validateProjectName(name);
      assert.equal(result === true, expected);
      if (result !== true) assert.equal(typeof result, "string");
    }),
  );
});

test("parsePackageManager: returns known managers unchanged and rejects everything else", () => {
  assert.equal(parsePackageManager(undefined), undefined);
  fc.assert(
    fc.property(fc.constantFrom(...PACKAGE_MANAGERS), (pm) => {
      assert.equal(parsePackageManager(pm), pm);
    }),
  );
  fc.assert(
    fc.property(
      fc.string({ maxLength: 10 }).filter((s) => !(PACKAGE_MANAGERS as string[]).includes(s)),
      (value) => {
        assert.throws(() => parsePackageManager(value), /Unknown package manager/);
      },
    ),
  );
});

test("detectPackageManager: follows the user agent prefix, defaults to pnpm", () => {
  fc.assert(
    fc.property(fc.constantFrom(...PACKAGE_MANAGERS), fc.string({ maxLength: 40 }), (pm, rest) => {
      assert.equal(detectPackageManager(`${pm}/${rest}`), pm);
    }),
  );
  fc.assert(
    fc.property(
      fc.string({ maxLength: 40 }).filter((ua) => !PACKAGE_MANAGERS.some((pm) => ua.startsWith(pm))),
      (ua) => {
        assert.equal(detectPackageManager(ua), "pnpm");
      },
    ),
  );
});

test("renderTemplate: values are inserted literally, even if they look like replacement patterns or tokens", () => {
  const value = fc.oneof(
    fc.string({ unit: "binary", maxLength: 30 }),
    fc.constantFrom("$&", "$1", "$'", "$`", "$$", "{{PROJECT_NAME}}", "{{X}}"),
  );
  fc.assert(
    fc.property(fc.string({ maxLength: 20 }), value, fc.string({ maxLength: 20 }), (before, v, after) => {
      fc.pre(!before.includes("{{") && !after.includes("{{") && !before.endsWith("{") && !after.startsWith("}"));
      assert.equal(renderTemplate(`${before}{{X}}${after}`, { X: v }), before + v + after);
    }),
  );
});

test("renderTemplate: text without known tokens is unchanged", () => {
  fc.assert(
    fc.property(fc.string({ maxLength: 60 }), (text) => {
      assert.equal(renderTemplate(text, {}), text);
      assert.equal(renderTemplate(text, {}, { json: true }), text);
    }),
  );
});

test("renderTemplate (json): every template package.json stays valid JSON and keeps the exact values", () => {
  // Reads this repository's own templates/ (Semgrep non-literal-fs-filename false positive)
  // nosemgrep
  const templates = fs.readdirSync(path.join(ROOT, "templates"));
  assert.ok(templates.length > 0);
  const sources = templates.map((t) =>
    // nosemgrep
    fs.readFileSync(path.join(ROOT, "templates", t, "package.json"), "utf8"),
  );
  const text = fc.string({ unit: "binary", maxLength: 40 });
  fc.assert(
    fc.property(text, text, (description, author) => {
      for (const source of sources) {
        const vars = {
          PROJECT_NAME: "my-bot",
          PROJECT_DESCRIPTION: description,
          AUTHOR_NAME: author,
          NODE_IRIS_VERSION: "^1.8.0",
        };
        const pkg = JSON.parse(renderTemplate(source, vars, { json: true }));
        assert.equal(pkg.name, "my-bot");
        assert.equal(pkg.description, description);
        assert.equal(pkg.author, author);
        assert.equal(pkg.dependencies["@delivery-junior/node-iris"], "^1.8.0");
      }
    }),
  );
});

test("resolveProjectDir: returns cwd/<name> for valid names and throws for everything else", () => {
  const cwd = path.resolve("/work/dir");
  fc.assert(
    fc.property(anyString, (name) => {
      if (validateProjectName(name) === true) {
        assert.equal(resolveProjectDir(cwd, name), path.join(cwd, name));
      } else {
        assert.throws(() => resolveProjectDir(cwd, name));
      }
    }),
  );
  for (const bad of ["..", ".", "../x", "a/b", "/abs", "a\\b", ""]) {
    assert.throws(() => resolveProjectDir(cwd, bad));
  }
});

test("fileIn: the result is always inside the directory, or it throws", () => {
  const dir = path.resolve("/work/dir/project");
  const segment = fc.constantFrom("..", ".", "a", "b.json", ".env", "", "/", "\\");
  const nameArb = fc.oneof(
    anyString,
    fc.array(segment, { maxLength: 6 }).map((parts) => parts.join("/")),
  );
  fc.assert(
    fc.property(nameArb, (name) => {
      let result: string;
      try {
        result = fileIn(dir, name);
      } catch {
        return;
      }
      const rel = path.relative(dir, result);
      assert.ok(rel !== "" && rel !== ".." && !rel.startsWith(`..${path.sep}`), `${name} -> ${result}`);
      assert.ok(!path.isAbsolute(rel));
    }),
  );
  assert.equal(fileIn(dir, "package.json"), path.join(dir, "package.json"));
  assert.throws(() => fileIn(dir, "../x"));
  assert.throws(() => fileIn(dir, "/etc/passwd"));
});
