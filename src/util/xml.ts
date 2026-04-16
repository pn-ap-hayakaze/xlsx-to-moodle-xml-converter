export function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function xmlEscapeWithBr(value: string): string {
  return value
    .split(/\r\n|\n|\r/g)
    .map((line) => xmlEscape(line))
    .join("<br />");
}

export function wrapInCdata(value: string): string {
  return `<![CDATA[${value.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}
