import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { WarningRecord } from "../types/warning";

const HEADER = ["row_number", "code", "message", "column", "question_name"];

export async function writeWarningsCsv(
  outputDirectory: string,
  baseName: string,
  warnings: WarningRecord[]
): Promise<string> {
  await mkdir(outputDirectory, { recursive: true });

  const csvLines = [HEADER.join(",")];
  for (const warning of warnings) {
    csvLines.push(
      [
        warning.rowNumber.toString(),
        warning.code,
        warning.message,
        warning.column ?? "",
        warning.questionName ?? ""
      ]
        .map(escapeCsvField)
        .join(",")
    );
  }

  const outputPath = join(outputDirectory, `${baseName}_warnings.csv`);
  await writeFile(outputPath, `${csvLines.join("\n")}\n`, "utf8");

  return outputPath;
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}
