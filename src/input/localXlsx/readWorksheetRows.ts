import * as XLSX from "xlsx";

export function readWorksheetRows(workbook: XLSX.WorkBook, sheetName?: string): string[][] {
  const targetSheetName = selectWorksheetName(workbook, sheetName);
  const worksheet = workbook.Sheets[targetSheetName];

  if (!worksheet) {
    throw new Error(`Worksheet not found: ${targetSheetName}`);
  }

  const rows = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    raw: false,
    defval: ""
  }) as unknown[][];

  return rows.map((row) => row.map((cell) => stringifyCell(cell)));
}

function selectWorksheetName(workbook: XLSX.WorkBook, requestedSheetName?: string): string {
  if (requestedSheetName) {
    if (!workbook.SheetNames.includes(requestedSheetName)) {
      throw new Error(`Worksheet does not exist: ${requestedSheetName}`);
    }

    return requestedSheetName;
  }

  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    throw new Error("Workbook does not contain any worksheets.");
  }

  return firstSheet;
}

function stringifyCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value);
}
