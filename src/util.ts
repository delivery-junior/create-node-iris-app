/**
 * Pure helpers used by the CLI. Kept free of I/O so they can be property-tested
 * (see test/property.test.ts).
 */

import path from "path";

export type PackageManager = "npm" | "pnpm" | "yarn";

export const PACKAGE_MANAGERS: PackageManager[] = ["pnpm", "npm", "yarn"];

const PROJECT_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * Validates a project name, which is also used as the target directory name.
 * Only letters, digits, `-` and `_` are allowed, so an accepted name can never
 * contain a path separator or be `.` / `..`.
 */
export function validateProjectName(input: string): true | string {
  if (!input.trim()) {
    return "Project name is required.";
  }
  if (!PROJECT_NAME_PATTERN.test(input)) {
    return "Project name can only contain letters, numbers, hyphens, and underscores.";
  }
  return true;
}

/** Detect the package manager from `npm_config_user_agent` (`pnpm create`, `yarn create`, `npm create`). */
export function detectPackageManager(userAgent: string = process.env.npm_config_user_agent ?? ""): PackageManager {
  if (userAgent.startsWith("pnpm")) return "pnpm";
  if (userAgent.startsWith("yarn")) return "yarn";
  if (userAgent.startsWith("npm")) return "npm";
  return "pnpm";
}

export function parsePackageManager(value: string | undefined): PackageManager | undefined {
  if (value === undefined) return undefined;
  if ((PACKAGE_MANAGERS as string[]).includes(value)) {
    return value as PackageManager;
  }
  throw new Error(
    `Unknown package manager '${value}'. Use one of: ${PACKAGE_MANAGERS.join(", ")}.`
  );
}

/** Placeholder name (without braces) → value, e.g. `{ PROJECT_NAME: "my-bot" }`. */
export type TemplateVariables = Record<string, string>;

/**
 * Replaces every `{{NAME}}` token whose NAME is in `vars`. Values are inserted
 * literally (a `$&` or `$1` in a value is not a replacement pattern), and with
 * `json: true` they are escaped so the token may sit inside a JSON string
 * literal (e.g. `"description": "{{PROJECT_DESCRIPTION}}"`) and the file stays
 * valid JSON. Unknown tokens are left as they are.
 */
export function renderTemplate(
  content: string,
  vars: TemplateVariables,
  options: { json?: boolean } = {}
): string {
  return content.replace(/\{\{([A-Z_]+)\}\}/g, (token, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(vars, name)) return token;
    const value = vars[name];
    return options.json ? JSON.stringify(value).slice(1, -1) : value;
  });
}

/**
 * Resolves the directory a project is created in: always a direct child of
 * `cwd` named exactly `projectName`. Throws if the name is invalid or would
 * resolve anywhere else, so later file operations never leave that directory.
 */
export function resolveProjectDir(cwd: string, projectName: string): string {
  const valid = validateProjectName(projectName);
  if (valid !== true) throw new Error(valid);
  // Semgrep path-join-resolve-traversal: projectName was validated just above ([A-Za-z0-9_-] only)
  // nosemgrep
  const target = path.resolve(cwd, projectName);
  if (path.relative(cwd, target) !== projectName) {
    throw new Error(`Invalid project directory: ${projectName}`);
  }
  return target;
}

/**
 * Path of a fixed, relative file name (e.g. "package.json", ".env.example") inside
 * an already-resolved directory. Rejects absolute names, `..` segments and names
 * that resolve to `dir` itself, so the result is always a path inside `dir`.
 */
export function fileIn(dir: string, name: string): string {
  if (path.isAbsolute(name) || name.split(/[\\/]/).includes("..")) {
    throw new Error(`Invalid file name: ${name}`);
  }
  // Semgrep path-join-resolve-traversal: name was checked above and the result is checked below
  const full = path.join(dir, name); // nosemgrep
  const rel = path.relative(dir, full);
  if (rel === "" || rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error(`Invalid file name: ${name}`);
  }
  return full;
}
