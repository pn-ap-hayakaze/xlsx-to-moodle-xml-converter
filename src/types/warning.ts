export type WarningCode =
  | "MISSING_REQUIRED_FIELD"
  | "INVALID_CORRECT_CHOICE"
  | "ROW_PARSE_ERROR";

export type WarningRecord = {
  rowNumber: number;
  code: WarningCode;
  message: string;
  column?: string;
  questionName?: string;
};
