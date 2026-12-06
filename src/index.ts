#!/usr/bin/env node
import chalk from "chalk";
import { execSync } from "child_process";
import { Command } from "commander";
import fs from "fs-extra";
import inquirer from "inquirer";
import ora from "ora";
import path from "path";
import {
  detectPackageManager,
  PACKAGE_MANAGERS,
  PackageManager,
  parsePackageManager,
  renderTemplate,
  resolveProjectDir,
  validateProjectName,
} from "./util";

// `// nosemgrep` below marks Semgrep path-traversal findings (non-literal-fs-filename) that were
// checked by hand: every path is either targetDir from resolveProjectDir() (a validated direct
// child of cwd), a fixed file name inside it, or this package's own templates/ directory.

interface ProjectAnswers {
  projectName: string;
  template: string;
  description: string;
  author: string;
  packageManager: PackageManager;
  installDependencies: boolean;
}

interface Template {
  name: string;
  description: string;
  path: string;
}

interface CliOptions {
  template?: string;
  description?: string;
  author?: string;
  packageManager?: string;
  install?: boolean;
  yes?: boolean;
}

/** Version range of @delivery-junior/node-iris written into generated projects. */
const NODE_IRIS_VERSION = "^1.8.0";

const DOCS_URL = "https://github.com/delivery-junior/node-iris";
const ISSUES_URL = "https://github.com/delivery-junior/create-node-iris-app/issues";

const TEMPLATES: Template[] = [
  {
    name: "simple",
    description: "Simple bot template with basic message handlers and controllers",
    path: "simple",
  },
  {
    name: "new-delete-member",
    description: "Bot template that handles member join/leave events and logs them",
    path: "new-delete-member",
  },
];

/** Files whose {{PLACEHOLDER}} tokens are substituted after copying. */
const TEMPLATED_FILES = ["package.json", "README.md"];

/**
 * npm strips `.gitignore` from published tarballs, so templates ship it as
 * `_gitignore` and it is renamed after copying.
 */
const RENAMED_FILES: Record<string, string> = {
  _gitignore: ".gitignore",
};

const program = new Command();

function readOwnVersion(): string {
  try {
    // nosemgrep
    const pkg = fs.readJsonSync(path.resolve(__dirname, "..", "package.json"));
    return typeof pkg.version === "string" ? pkg.version : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function findTemplate(name: string): Template | undefined {
  return TEMPLATES.find((t) => t.name === name);
}

function packageManagerChoices(defaultPm: PackageManager) {
  return PACKAGE_MANAGERS.map((pm) => ({
    name: pm === defaultPm ? `${pm} (recommended)` : pm,
    value: pm,
  }));
}

async function main(options: CliOptions = {}): Promise<void> {
  console.log(chalk.blue.bold("🤖 Create Node Iris App"));
  console.log(chalk.gray("Easily start your KakaoTalk bot project!\n"));

  const defaultPm = parsePackageManager(options.packageManager) ?? detectPackageManager();

  const answers = await inquirer.prompt<ProjectAnswers>([
    {
      type: "input",
      name: "projectName",
      message: "Project name:",
      default: "my-iris-bot",
      validate: validateProjectName,
    },
    {
      type: "select",
      name: "template",
      message: "Select a template:",
      choices: TEMPLATES.map((t) => ({
        name: `${t.name} - ${t.description}`,
        value: t.name,
      })),
    },
    {
      type: "input",
      name: "description",
      message: "Project description (optional):",
      default: "",
    },
    {
      type: "input",
      name: "author",
      message: "Author name (optional):",
      default: "",
    },
    {
      type: "select",
      name: "packageManager",
      message: "Package manager:",
      choices: packageManagerChoices(defaultPm),
      default: defaultPm,
    },
    {
      type: "confirm",
      name: "installDependencies",
      message: "Install dependencies automatically?",
      default: true,
    },
  ]);

  await createProject(answers);
}

async function applyTemplateVariables(
  targetDir: string,
  answers: ProjectAnswers
): Promise<void> {
  const { projectName, description, author } = answers;
  const vars = {
    PROJECT_NAME: projectName,
    PROJECT_DESCRIPTION: description || "KakaoTalk bot project",
    AUTHOR_NAME: author,
    NODE_IRIS_VERSION,
  };
  for (const file of TEMPLATED_FILES) {
    const filePath = path.join(targetDir, file);
    // nosemgrep
    if (!(await fs.pathExists(filePath))) continue;
    // nosemgrep
    const content = await fs.readFile(filePath, "utf8");
    // package.json values sit inside JSON string literals, so escape them there
    const replaced = renderTemplate(content, vars, { json: file.endsWith(".json") });
    // nosemgrep
    await fs.writeFile(filePath, replaced);
  }
}

async function renameSpecialFiles(targetDir: string): Promise<void> {
  for (const [from, to] of Object.entries(RENAMED_FILES)) {
    const fromPath = path.join(targetDir, from);
    // nosemgrep
    if (await fs.pathExists(fromPath)) {
      // nosemgrep
      await fs.move(fromPath, path.join(targetDir, to), { overwrite: true });
    }
  }
}

async function createProject(
  answers: ProjectAnswers,
  options: { nonInteractive?: boolean } = {}
): Promise<void> {
  const { projectName, template, packageManager, installDependencies } = answers;

  const templateInfo = findTemplate(template);
  if (!templateInfo) {
    console.error(
      chalk.red(
        `Unknown template '${template}'. Available: ${TEMPLATES.map((t) => t.name).join(", ")}`
      )
    );
    process.exit(1);
  }

  // Every file operation below stays inside targetDir (a validated direct child of cwd)
  // or reads from this package's own templates/ directory.
  const targetDir = resolveProjectDir(process.cwd(), projectName);
  const templateDir = path.resolve(__dirname, "..", "templates", templateInfo.path);

  // Check if project directory exists
  // nosemgrep
  if (fs.existsSync(targetDir)) {
    if (options.nonInteractive) {
      console.error(
        chalk.red(`Directory '${projectName}' already exists. Remove it or choose another name.`)
      );
      process.exit(1);
    }
    const { overwrite } = await inquirer.prompt<{ overwrite: boolean }>([
      {
        type: "confirm",
        name: "overwrite",
        message: `Directory '${projectName}' already exists. Overwrite?`,
        default: false,
      },
    ]);

    if (!overwrite) {
      console.log(chalk.yellow("Project creation cancelled."));
      return;
    }

    // nosemgrep
    await fs.remove(targetDir);
  }

  const spinner = ora("Creating project...").start();

  try {
    // Copy template
    // nosemgrep
    await fs.copy(templateDir, targetDir);
    await renameSpecialFiles(targetDir);

    // Template variable substitution (package.json, README.md)
    await applyTemplateVariables(targetDir, answers);

    // Create .env file (copy from .env.example)
    const envExamplePath = path.join(targetDir, ".env.example");
    const envPath = path.join(targetDir, ".env");
    // nosemgrep
    if (await fs.pathExists(envExamplePath)) {
      // nosemgrep
      await fs.copy(envExamplePath, envPath);
    }

    spinner.succeed("Project created successfully!");

    // Install dependencies
    if (installDependencies) {
      const installSpinner = ora("Installing dependencies...").start();
      try {
        execSync(`${packageManager} install`, { cwd: targetDir, stdio: "pipe" });
        installSpinner.succeed("Dependencies installed successfully!");
      } catch {
        installSpinner.fail("Failed to install dependencies.");
        console.log(chalk.yellow("Please install dependencies manually:"));
        console.log(chalk.gray(`cd ${projectName}`));
        console.log(chalk.gray(`${packageManager} install`));
      }
    }

    // Success message and next steps
    const steps: string[] = [`cd ${projectName}`];
    if (!installDependencies) {
      steps.push(`${packageManager} install`);
    }
    steps.push("Configure .env file with your bot settings (IRIS_URL)");
    if (templateInfo.name === "new-delete-member") {
      steps.push(`${packageManager} run db:push`);
    }
    steps.push(`${packageManager} run dev`);

    console.log("\n" + chalk.green.bold("🎉 Project created successfully!"));
    console.log("\nNext steps:");
    steps.forEach((step, i) => console.log(chalk.cyan(`${i + 1}. ${step}`)));

    console.log(`\n📖 Documentation: ${DOCS_URL}`);
    console.log(`🐛 Report issues: ${ISSUES_URL}`);
  } catch (error) {
    spinner.fail("Failed to create project.");
    console.error(chalk.red("Error:"), error);
    process.exit(1);
  }
}

program
  .name("create-node-iris-app")
  .description("Node Iris template generator for KakaoTalk bot projects")
  .version(readOwnVersion())
  .argument("[project-name]", "Project name")
  .option(
    "-t, --template <template>",
    `Template to use (${TEMPLATES.map((t) => t.name).join(", ")})`
  )
  .option("-d, --description <description>", "Project description")
  .option("-a, --author <author>", "Author name")
  .option("-p, --package-manager <pm>", `Package manager (${PACKAGE_MANAGERS.join(", ")})`)
  .option("--no-install", "Skip installing dependencies")
  .option("-y, --yes", "Skip prompts and use defaults for anything not given")
  .action(async (projectName: string | undefined, options: CliOptions) => {
    try {
      if (options.template !== undefined && !findTemplate(options.template)) {
        throw new Error(
          `Unknown template '${options.template}'. Available: ${TEMPLATES.map((t) => t.name).join(", ")}`
        );
      }
      const packageManager = parsePackageManager(options.packageManager);

      if (!projectName) {
        if (options.yes) {
          throw new Error("A project name is required when using --yes.");
        }
        await main(options);
        return;
      }

      const valid = validateProjectName(projectName);
      if (valid !== true) {
        throw new Error(valid);
      }

      // If project name is provided as argument, skip some steps
      const answers: ProjectAnswers = {
        projectName,
        template: options.template || "simple",
        description: options.description ?? "",
        author: options.author ?? "",
        packageManager: packageManager ?? detectPackageManager(),
        installDependencies: options.install !== false,
      };

      if (!options.yes) {
        // Ask only for what was not given on the command line
        const defaultPm = answers.packageManager;
        const additionalAnswers = await inquirer.prompt<Partial<ProjectAnswers>>([
          {
            type: "input",
            name: "description",
            message: "Project description (optional):",
            default: "",
            when: options.description === undefined,
          },
          {
            type: "input",
            name: "author",
            message: "Author name (optional):",
            default: "",
            when: options.author === undefined,
          },
          {
            type: "select",
            name: "packageManager",
            message: "Package manager:",
            choices: packageManagerChoices(defaultPm),
            default: defaultPm,
            when: packageManager === undefined,
          },
          {
            type: "confirm",
            name: "installDependencies",
            message: "Install dependencies automatically?",
            default: true,
            when: options.install !== false,
          },
        ]);
        Object.assign(answers, additionalAnswers);
      }

      await createProject(answers, { nonInteractive: options.yes });
    } catch (error) {
      console.error(chalk.red(error instanceof Error ? error.message : String(error)));
      process.exit(1);
    }
  });

if (require.main === module) {
  program.parse();
}

export { createProject, main };
export type { ProjectAnswers };
