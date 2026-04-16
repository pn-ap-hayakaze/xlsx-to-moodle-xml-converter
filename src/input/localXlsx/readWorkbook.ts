import * as XLSX from "xlsx";

export function readWorkbook(inputPath: string): XLSX.WorkBook {
  if (!/\.xlsx$/i.test(inputPath)) {
    throw new Error(`Input file must be a .xlsx file: ${inputPath}`);
  }

  try {
    return XLSX.readFile(inputPath, {
      cellDates: false,
      dense: false
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to open workbook: ${reason}`);
  }
}
