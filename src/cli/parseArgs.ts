export type LogLevel = "info" | "warn" | "debug";

export type CliOptions = {
  input: string;
  outputDir: string;
  sheetName?: string;
  logLevel: LogLevel;
};

const HELP_FLAGS = new Set(["-h", "--help"]);

export function formatUsage(): string {
  return [
    "Usage:",
    "  node dist/src/index.js --input <local-xlsx-path> --output-dir <directory> [--sheet-name <worksheet-name>] [--log-level <info|warn|debug>]",
    "",
    "Examples:",
    "  node dist/src/index.js --input ./input.xlsx --output-dir ./out",
    "  node dist/src/index.js --input ./input.xlsx --sheet-name Sheet1 --output-dir ./out"
  ].join("\n");
}

export function parseArgs(argv: string[]): CliOptions {
  if (argv.length === 0 || argv.some((value) => HELP_FLAGS.has(value))) {
    throw new Error(formatUsage());
  }

  const options: Partial<CliOptions> = {
    logLevel: "info"
  };

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];

    switch (current) {
      case "--input":
        options.input = readNextValue(argv, index, "--input");
        index += 1;
        break;
      case "--output-dir":
        options.outputDir = readNextValue(argv, index, "--output-dir");
        index += 1;
        break;
      case "--sheet-name":
        options.sheetName = readNextValue(argv, index, "--sheet-name");
        index += 1;
        break;
      case "--log-level": {
        const logLevel = readNextValue(argv, index, "--log-level");
        if (!isLogLevel(logLevel)) {
          throw new Error(`Invalid --log-level value: ${logLevel}`);
        }

        options.logLevel = logLevel;
        index += 1;
        break;
      }
      default:
        throw new Error(`Unknown argument: ${current}`);
    }
  }

  if (!options.input) {
    throw new Error("Missing required argument: --input");
  }

  if (!options.outputDir) {
    throw new Error("Missing required argument: --output-dir");
  }

  return {
    input: options.input,
    outputDir: options.outputDir,
    sheetName: options.sheetName,
    logLevel: options.logLevel ?? "info"
  };
}

function readNextValue(argv: string[], currentIndex: number, flag: string): string {
  const value = argv[currentIndex + 1];

  if (!value || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }

  return value;
}

function isLogLevel(value: string): value is LogLevel {
  return value === "info" || value === "warn" || value === "debug";
}
