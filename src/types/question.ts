export const REQUIRED_FIELDS = [
  "category",
  "question_text",
  "choice_1",
  "choice_2",
  "choice_3",
  "choice_4",
  "correct_choice"
] as const;

export const TEMPLATE_COLUMNS = [
  "category",
  "subcategory",
  "question_text",
  "choice_1",
  "choice_2",
  "choice_3",
  "choice_4",
  "correct_choice",
  "explanation"
] as const;

export type TemplateColumn = (typeof TEMPLATE_COLUMNS)[number];
export type RequiredField = (typeof REQUIRED_FIELDS)[number];
export type CorrectChoice = "①" | "②" | "③" | "④";

export type RawQuestionRow = {
  rowNumber: number;
  sequenceNumber: number;
  category?: string;
  subcategory?: string;
  question_name?: string;
  question_text?: string;
  choice_1?: string;
  choice_2?: string;
  choice_3?: string;
  choice_4?: string;
  correct_choice?: string;
  explanation?: string;
};

export type QuestionRow = {
  rowNumber: number;
  category: string;
  subcategory?: string;
  questionName: string;
  questionText: string;
  choices: [string, string, string, string];
  correctChoice: CorrectChoice;
  explanation?: string;
};

export function generateQuestionName(sequenceNumber: number): string {
  return `Q${String(sequenceNumber).padStart(4, "0")}`;
}
