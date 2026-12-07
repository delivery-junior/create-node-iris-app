/**
 * In-process tests of the CLI (dist/index.js, so templates/ and package.json resolve as in
 * the published package). Run `npm run build` first.
 *
 * Prompts and the dependency install are replaced through the exported `deps` object, so
 * nothing waits for a TTY, nothing is installed and no network is used. Every project is
 * created in a fresh directory under os.tmpdir(); `process.exit` is stubbed to throw.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, mock, test } from "node:test";
import type * as Cli from "../src/index";

// compiled to .test-build/test/index.test.js
const root = path.resolve(__dirname, "..", "..");
// eslint-disable-next-line @typescript-eslint/no-require-imports -- load the built CLI, typed from its source
const cli: typeof Cli = require(path.join(root, "dist", "index.js"));
// the same module instance dist/index.js uses, so its methods can be stubbed
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fsExtra: typeof import("fs-extra") = require("fs-extra");

const TEMPLATES = ["simple", "new-delete-member"];

class ExitCalled extends Error {
  constructor(readonly code: number | string | null | undefined) {
    super(`process.exit(${code})`);
  }
}

interface Question {
  name: string;
  type: string;
  default?: unknown;
  when?: boolean;
  choices?: Array<{ name: string; value: string }>;
  validate?: (input: string) => true | string;
}

let cwd: string;
let originalCwd: string;
let out: string[];
let err: string[];
let asked: Question[][];
let installs: Array<{ pm: string; cwd: string }>;
const realDeps = { ...cli.deps };

/** Answers the prompts with `answers`, skipping questions whose `when` is false, like inquirer. */
function answerWith(...rounds: Array<Record<string, unknown>>): void {
  let round = 0;
  cli.deps.prompt = (async (questions: Question[]) => {
    asked.push(questions);
    const given = rounds[round++] ?? {};
    const result: Record<string, unknown> = {};
    for (const q of questions) {
      if (q.when === false) continue;
      // like inquirer, a select without a default starts on its first choice
      result[q.name] = q.name in given ? given[q.name] : (q.default ?? q.choices?.[0]?.value);
    }
    return result;
  }) as unknown as typeof cli.deps.prompt;
}

/** Runs the CLI with `args` (as typed after `create-node-iris-app`). */
async function runCli(...args: string[]): Promise<void> {
  const program = cli.createProgram().exitOverride();
  await program.parseAsync(["node", "create-node-iris-app", ...args]);
}

async function expectExit(promise: Promise<unknown>, code = 1): Promise<void> {
  await assert.rejects(promise, (e: unknown) => e instanceof ExitCalled && e.code === code);
}

function readJson(...segments: string[]) {
  return JSON.parse(fs.readFileSync(path.join(cwd, ...segments), "utf8"));
}

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

beforeEach(() => {
  originalCwd = process.cwd();
  cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cnia-unit-"));
  process.chdir(cwd);
  out = [];
  err = [];
  asked = [];
  installs = [];
  mock.method(console, "log", (...a: unknown[]) => void out.push(a.join(" ")));
  mock.method(console, "error", (...a: unknown[]) => void err.push(a.join(" ")));
  mock.method(process, "exit", (code?: number) => {
    throw new ExitCalled(code);
  });
  cli.deps.install = (pm, dir) => void installs.push({ pm, cwd: dir });
  answerWith();
  delete process.env.npm_config_user_agent;
});

afterEach(() => {
  mock.restoreAll();
  Object.assign(cli.deps, realDeps);
  process.chdir(originalCwd);
  fs.rmSync(cwd, { recursive: true, force: true });
});

for (const template of TEMPLATES) {
  test(`interactive: '${template}' is generated with every placeholder filled`, async () => {
    answerWith({
      projectName: "my-bot",
      template,
      description: 'a "quoted" \\ bot $&',
      author: "Kim",
      packageManager: "yarn",
      installDependencies: true,
    });
    await runCli();

    const dir = path.join(cwd, "my-bot");
    const pkg = readJson("my-bot", "package.json");
    assert.equal(pkg.name, "my-bot");
    assert.equal(pkg.description, 'a "quoted" \\ bot $&');
    assert.equal(pkg.author, "Kim");
    assert.match(pkg.dependencies["@delivery-junior/node-iris"], /^\^\d+\.\d+\.\d+$/);

    // Iris-EX: token / tlsFingerprint come from .env and are passed to Bot (and KakaoLink), never IRIS_HOST
    const envExample = fs.readFileSync(path.join(dir, ".env.example"), "utf8");
    assert.match(envExample, /^IRIS_TOKEN=$/m);
    assert.match(envExample, /^IRIS_TLS_FINGERPRINT=$/m);
    const app = fs.readFileSync(path.join(dir, "src", "app.ts"), "utf8");
    assert.match(app, /token: process\.env\.IRIS_TOKEN \|\| undefined/);
    assert.match(app, /tlsFingerprint: process\.env\.IRIS_TLS_FINGERPRINT \|\| undefined/);

    assert.ok(fs.existsSync(path.join(dir, ".gitignore")));
    assert.ok(!fs.existsSync(path.join(dir, "_gitignore")));
    assert.equal(
      fs.readFileSync(path.join(dir, ".env"), "utf8"),
      fs.readFileSync(path.join(dir, ".env.example"), "utf8"),
    );
    const readme = fs.readFileSync(path.join(dir, "README.md"), "utf8");
    assert.ok(readme.includes("my-bot"));
    for (const file of walk(dir)) {
      assert.doesNotMatch(fs.readFileSync(file, "utf8"), /\{\{[A-Z_]+\}\}/, path.relative(dir, file));
    }
    // every template file is copied
    const templateFiles = walk(path.join(root, "templates", template)).map((f) =>
      path.relative(path.join(root, "templates", template), f).replace(/^_gitignore$/, ".gitignore"),
    );
    for (const f of templateFiles) assert.ok(fs.existsSync(path.join(dir, f)), f);

    assert.deepEqual(installs, [{ pm: "yarn", cwd: dir }]);
    const log = out.join("\n");
    assert.match(log, /1\. cd my-bot/);
    assert.doesNotMatch(log, /yarn install/);
    assert.match(log, /yarn run dev/);
    assert.equal(/yarn run db:push/.test(log), template === "new-delete-member");
  });
}

test("interactive: asks every question, with the detected package manager recommended", async () => {
  process.env.npm_config_user_agent = "npm/10.9.0 node/v22.12.0 linux x64";
  answerWith({ installDependencies: false });
  await runCli();

  const names = asked[0].map((q) => q.name);
  assert.deepEqual(names, [
    "projectName",
    "template",
    "description",
    "author",
    "packageManager",
    "installDependencies",
  ]);
  const pmQuestion = asked[0].find((q) => q.name === "packageManager")!;
  assert.equal(pmQuestion.default, "npm");
  assert.deepEqual(
    pmQuestion.choices!.map((c) => c.name),
    ["pnpm", "npm (recommended)", "yarn"],
  );
  const templateQuestion = asked[0].find((q) => q.name === "template")!;
  assert.deepEqual(
    templateQuestion.choices!.map((c) => c.value),
    TEMPLATES,
  );
  const validate = asked[0].find((q) => q.name === "projectName")!.validate!;
  assert.equal(validate("ok_name-1"), true);
  assert.match(String(validate("../x")), /can only contain/);

  // defaults: my-iris-bot, first template, generic description, nothing installed
  const pkg = readJson("my-iris-bot", "package.json");
  assert.equal(pkg.description, "KakaoTalk bot project");
  assert.equal(pkg.author, "");
  assert.deepEqual(installs, []);
  assert.match(out.join("\n"), /2\. npm install/);
});

test("interactive: -p sets the recommended package manager", async () => {
  answerWith({});
  await runCli("-p", "yarn", "--no-install");
  assert.equal(asked[0].find((q) => q.name === "packageManager")!.default, "yarn");
});

test("project name given: only asks for what is missing from the command line", async () => {
  answerWith({ author: "Lee" });
  await runCli("bot", "-d", "desc", "-p", "pnpm", "--no-install");

  assert.equal(asked.length, 1);
  const shown = asked[0].filter((q) => q.when !== false).map((q) => q.name);
  assert.deepEqual(shown, ["author"]);
  const pkg = readJson("bot", "package.json");
  assert.equal(pkg.description, "desc");
  assert.equal(pkg.author, "Lee");
  assert.deepEqual(installs, []);
  assert.match(out.join("\n"), /pnpm install/);
});

test("project name given: prompted answers override the defaults", async () => {
  answerWith({ description: "asked", author: "Park", packageManager: "npm", installDependencies: true });
  await runCli("bot", "-t", "new-delete-member");

  const shown = asked[0].filter((q) => q.when !== false).map((q) => q.name);
  assert.deepEqual(shown, ["description", "author", "packageManager", "installDependencies"]);
  assert.equal(readJson("bot", "package.json").description, "asked");
  assert.deepEqual(installs, [{ pm: "npm", cwd: path.join(cwd, "bot") }]);
  assert.match(out.join("\n"), /npm run db:push/);
});

test("--yes: no prompts, defaults for everything not given", async () => {
  process.env.npm_config_user_agent = "pnpm/9.0.0";
  await runCli("bot", "--yes");
  assert.equal(asked.length, 0);
  assert.deepEqual(installs, [{ pm: "pnpm", cwd: path.join(cwd, "bot") }]);
  assert.ok(fs.existsSync(path.join(cwd, "bot", "src", "index.ts")));
});

test("a failed install keeps the project and prints the manual command", async () => {
  cli.deps.install = () => {
    throw new Error("network down");
  };
  await runCli("bot", "--yes", "-p", "npm");
  assert.ok(fs.existsSync(path.join(cwd, "bot", "package.json")));
  const log = out.join("\n");
  assert.match(log, /Please install dependencies manually/);
  assert.match(log, /npm install/);
  assert.match(log, /Project created successfully/);
});

test("existing directory: declining the overwrite leaves it untouched", async () => {
  fs.mkdirSync(path.join(cwd, "bot"));
  fs.writeFileSync(path.join(cwd, "bot", "keep.txt"), "x");
  answerWith({}, { overwrite: false });
  await runCli("bot", "--no-install", "-d", "", "-a", "", "-p", "npm");

  assert.equal(asked[1][0].name, "overwrite");
  assert.equal(asked[1][0].default, false);
  assert.deepEqual(fs.readdirSync(path.join(cwd, "bot")), ["keep.txt"]);
  assert.match(out.join("\n"), /cancelled/);
});

test("existing directory: accepting the overwrite replaces it", async () => {
  fs.mkdirSync(path.join(cwd, "bot"));
  fs.writeFileSync(path.join(cwd, "bot", "stale.txt"), "x");
  answerWith({}, { overwrite: true });
  await runCli("bot", "--no-install", "-d", "", "-a", "", "-p", "npm");

  assert.ok(!fs.existsSync(path.join(cwd, "bot", "stale.txt")));
  assert.equal(readJson("bot", "package.json").name, "bot");
});

test("--yes: an existing directory is an error, not a prompt", async () => {
  fs.mkdirSync(path.join(cwd, "bot"));
  await expectExit(runCli("bot", "--yes", "--no-install"));
  assert.equal(asked.length, 0);
  assert.match(err.join("\n"), /already exists/);
  assert.deepEqual(fs.readdirSync(path.join(cwd, "bot")), []);
});

const rejected: Array<[string, string[], RegExp]> = [
  [
    "an unknown template",
    ["bot", "-t", "nope", "--yes"],
    /Unknown template 'nope'. Available: simple, new-delete-member/,
  ],
  ["an unknown package manager", ["bot", "-p", "bun", "--yes"], /Unknown package manager 'bun'/],
  ["--yes without a project name", ["--yes"], /project name is required/],
  ["an invalid project name", ["my bot", "--yes"], /can only contain/],
  ["an empty project name", [" ", "--yes"], /required/],
];

for (const [what, args, message] of rejected) {
  test(`rejects ${what} before asking or writing anything`, async () => {
    await expectExit(runCli(...args));
    assert.match(err.join("\n"), message);
    assert.equal(asked.length, 0);
    assert.deepEqual(fs.readdirSync(cwd), []);
  });
}

test("createProject: an unknown template exits with the list of templates", async () => {
  await expectExit(
    cli.createProject({
      projectName: "bot",
      template: "nope",
      description: "",
      author: "",
      packageManager: "npm",
      installDependencies: false,
    }),
  );
  assert.match(err.join("\n"), /Unknown template 'nope'/);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("a failure while copying the template is reported and exits 1", async () => {
  mock.method(fsExtra, "copy", async () => {
    throw new Error("disk full");
  });
  await expectExit(runCli("bot", "--yes", "--no-install"));
  assert.match(err.join("\n"), /disk full/);
  assert.deepEqual(installs, []);
});

test(
  "the default installer runs '<pm> install' in the project directory without a shell",
  { skip: process.platform === "win32" },
  () => {
    // a fake `npm` on PATH records where and how it was called; nothing is downloaded
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), "cnia-bin-"));
    const marker = path.join(bin, "called");
    fs.writeFileSync(path.join(bin, "npm"), `#!/bin/sh\necho "$PWD $*" > "${marker}"\n`, { mode: 0o755 });
    const project = fs.mkdtempSync(path.join(os.tmpdir(), "cnia-proj-"));
    const savedPath = process.env.PATH;
    process.env.PATH = bin;
    try {
      realDeps.install("npm", project);
    } finally {
      process.env.PATH = savedPath;
    }
    assert.equal(fs.readFileSync(marker, "utf8").trim(), `${fs.realpathSync(project)} install`);
    // a failing install surfaces as an exception (handled by createProject)
    fs.writeFileSync(path.join(bin, "npm"), "#!/bin/sh\nexit 3\n", { mode: 0o755 });
    process.env.PATH = bin;
    try {
      assert.throws(() => realDeps.install("npm", project));
    } finally {
      process.env.PATH = savedPath;
      fs.rmSync(bin, { recursive: true, force: true });
      fs.rmSync(project, { recursive: true, force: true });
    }
  },
);

test("--version falls back to 0.0.0 when package.json cannot be read", () => {
  mock.method(fsExtra, "readJsonSync", () => {
    throw new Error("ENOENT");
  });
  assert.equal(cli.createProgram().version(), "0.0.0");
});

test("--version falls back to 0.0.0 when package.json has no string version", () => {
  mock.method(fsExtra, "readJsonSync", () => ({ version: 2 }));
  assert.equal(cli.createProgram().version(), "0.0.0");
});

test("a template without README.md is still generated, with package.json filled in", async () => {
  // drop README.md right after the template is copied, as if a template shipped without one
  const realCopy = fsExtra.copy.bind(fsExtra) as (src: string, dest: string) => Promise<void>;
  mock.method(fsExtra, "copy", async (src: string, dest: string) => {
    await realCopy(src, dest);
    if (path.basename(dest) === "bot") fs.rmSync(path.join(dest, "README.md"));
  });
  await runCli("bot", "--yes", "--no-install", "-d", "no readme");

  assert.ok(!fs.existsSync(path.join(cwd, "bot", "README.md")));
  assert.equal(readJson("bot", "package.json").description, "no readme");
  assert.match(out.join("\n"), /Project created successfully/);
});

test("a non-Error rejection (e.g. from a prompt) is printed as-is and exits 1", async () => {
  cli.deps.prompt = (async () => {
    throw "prompt aborted";
  }) as unknown as typeof cli.deps.prompt;
  await expectExit(runCli("bot"));
  assert.match(err.join("\n"), /prompt aborted/);
  assert.deepEqual(fs.readdirSync(cwd), []);
});
