import { basename, extname } from "node:path";

export function sanitizeFileName(value: string): string {
  const normalized = value
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, " ")
    .trim();

  return normalized || "output";
}

export function stripExtension(value: string): string {
  const extension = extname(value);
  return basename(value, extension);
}
