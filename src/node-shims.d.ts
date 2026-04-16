declare module "node:fs/promises" {
  export function mkdir(path: string, options?: { recursive?: boolean }): Promise<unknown>;
  export function writeFile(path: string, data: string, encoding?: string): Promise<void>;
}

declare module "node:path" {
  export function basename(path: string, suffix?: string): string;
  export function extname(path: string): string;
  export function join(...paths: string[]): string;
}

declare module "node:process" {
  const process: {
    argv: string[];
    exitCode?: number;
    stdout: { write(chunk: string): boolean };
    stderr: { write(chunk: string): boolean };
  };

  export default process;
}
