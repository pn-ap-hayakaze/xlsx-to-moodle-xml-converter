import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function writeXml(outputDirectory: string, baseName: string, xml: string): Promise<string> {
  await mkdir(outputDirectory, { recursive: true });

  const outputPath = join(outputDirectory, `${baseName}_output.xml`);
  await writeFile(outputPath, xml, "utf8");

  return outputPath;
}
