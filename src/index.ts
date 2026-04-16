import process from "node:process";
import { basename } from "node:path";
import { formatUsage, parseArgs } from "./cli/parseArgs";
import { detectInputType } from "./input/detectInputType";
import { readWorkbook } from "./input/localXlsx/readWorkbook";
import { readWorksheetRows } from "./input/localXlsx/readWorksheetRows";
import { writeWarningsCsv } from "./output/writeWarningsCsv";
import { writeWarningsJson } from "./output/writeWarningsJson";
import { writeXml } from "./output/writeXml";
import { mapRows } from "./parse/mapRows";
import { buildQuizXml } from "./transform/buildQuizXml";
import { stripExtension, sanitizeFileName } from "./util/fileName";
import { validateRow } from "./validate/validateRow";

async function main(): Promise<void> {
  try {
    const cliOptions = parseArgs(process.argv.slice(2));
    const inputType = detectInputType(cliOptions.input);

    if (inputType !== "local-xlsx") {
      throw new Error("The current MVP supports only local .xlsx files.");
    }

    const workbook = readWorkbook(cliOptions.input);
    const worksheetRows = readWorksheetRows(workbook, cliOptions.sheetName);
    const rawRows = mapRows(worksheetRows);
    const questions = [];
    const warnings = [];

    for (const rawRow of rawRows) {
      const result = validateRow(rawRow);
      warnings.push(...result.warnings);

      if (result.question) {
        questions.push(result.question);
      }
    }

    const baseName = sanitizeFileName(stripExtension(basename(cliOptions.input)));
    const xml = buildQuizXml(questions);

    const [xmlPath, warningsCsvPath, warningsJsonPath] = await Promise.all([
      writeXml(cliOptions.outputDir, baseName, xml),
      writeWarningsCsv(cliOptions.outputDir, baseName, warnings),
      writeWarningsJson(cliOptions.outputDir, baseName, warnings)
    ]);

    process.stdout.write(
      [
        `Converted ${questions.length} question(s).`,
        `Warnings: ${warnings.length}`,
        `XML: ${xmlPath}`,
        `CSV: ${warningsCsvPath}`,
        `JSON: ${warningsJsonPath}`
      ].join("\n") + "\n"
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n\n${formatUsage()}\n`);
    process.exitCode = 1;
  }
}

void main();
