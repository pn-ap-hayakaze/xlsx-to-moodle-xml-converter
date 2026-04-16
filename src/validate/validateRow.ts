import {
  CorrectChoice,
  QuestionRow,
  RawQuestionRow,
  REQUIRED_FIELDS,
  generateQuestionName
} from "../types/question";
import { WarningRecord } from "../types/warning";

type ValidationResult = {
  question?: QuestionRow;
  warnings: WarningRecord[];
};

const ALLOWED_CHOICES: CorrectChoice[] = ["①", "②", "③", "④"];

export function validateRow(rawRow: RawQuestionRow): ValidationResult {
  const warnings: WarningRecord[] = [];
  const normalized = normalizeRawRow(rawRow);
  const questionName = normalized.question_name ?? generateQuestionName(normalized.sequenceNumber);

  for (const field of REQUIRED_FIELDS) {
    if (!normalized[field]) {
      warnings.push({
        rowNumber: normalized.rowNumber,
        code: "MISSING_REQUIRED_FIELD",
        message: `${field} is empty`,
        column: field,
        questionName
      });
    }
  }

  if (normalized.correct_choice && !ALLOWED_CHOICES.includes(normalized.correct_choice as CorrectChoice)) {
    warnings.push({
      rowNumber: normalized.rowNumber,
      code: "INVALID_CORRECT_CHOICE",
      message: "correct_choice must be one of ①, ②, ③, ④",
      column: "correct_choice",
      questionName
    });
  }

  if (warnings.length > 0) {
    return { warnings };
  }

  return {
    question: {
      rowNumber: normalized.rowNumber,
      category: normalized.category as string,
      subcategory: normalized.subcategory,
      questionName,
      questionText: normalized.question_text as string,
      choices: [
        normalized.choice_1 as string,
        normalized.choice_2 as string,
        normalized.choice_3 as string,
        normalized.choice_4 as string
      ],
      correctChoice: normalized.correct_choice as CorrectChoice,
      explanation: normalized.explanation
    },
    warnings
  };
}

function normalizeRawRow(rawRow: RawQuestionRow): RawQuestionRow {
  return {
    rowNumber: rawRow.rowNumber,
    sequenceNumber: rawRow.sequenceNumber,
    category: normalizeValue(rawRow.category),
    subcategory: normalizeValue(rawRow.subcategory),
    question_name: normalizeValue(rawRow.question_name),
    question_text: normalizeValue(rawRow.question_text),
    choice_1: normalizeValue(rawRow.choice_1),
    choice_2: normalizeValue(rawRow.choice_2),
    choice_3: normalizeValue(rawRow.choice_3),
    choice_4: normalizeValue(rawRow.choice_4),
    correct_choice: normalizeValue(rawRow.correct_choice),
    explanation: normalizeValue(rawRow.explanation)
  };
}

function normalizeValue(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}
