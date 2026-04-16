import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { WarningRecord } from "../types/warning";

export async function writeWarningsJson(
  outputDirectory: string,
  baseName: string,
  warnings: WarningRecord[]
): Promise<string> {
  await mkdir(outputDirectory, { recursive: true });

  const outputPath = join(outputDirectory, `${baseName}_warnings.json`);
  await writeFile(outputPath, JSON.stringify(warnings, null, 2), "utf8");

  return outputPath;
}
