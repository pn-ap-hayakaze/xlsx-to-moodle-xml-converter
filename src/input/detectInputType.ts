export type InputType = "local-xlsx" | "unsupported";

export function detectInputType(input: string): InputType {
  if (/\.xlsx$/i.test(input)) {
    return "local-xlsx";
  }

  return "unsupported";
}
