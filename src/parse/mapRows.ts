import { RawQuestionRow, TEMPLATE_COLUMNS, TemplateColumn } from "../types/question";

export function mapRows(tabularRows: string[][]): RawQuestionRow[] {
  if (tabularRows.length === 0) {
    throw new Error("Worksheet is empty.");
  }

  const headers = tabularRows[0].map((value) => value.trim());
  const missingHeaders = TEMPLATE_COLUMNS.filter((column) => !headers.includes(column));

  if (missingHeaders.length > 0) {
    throw new Error(`Worksheet header is missing expected columns: ${missingHeaders.join(", ")}`);
  }

  const headerIndexes = createHeaderIndexMap(headers);
  const questionNameIndex = headers.indexOf("question_name");
  const mappedRows: RawQuestionRow[] = [];
  let sequenceNumber = 1;

  for (let index = 1; index < tabularRows.length; index += 1) {
    const row = tabularRows[index];
    if (isBlankRow(row)) {
      continue;
    }

    mappedRows.push({
      rowNumber: index + 1,
      sequenceNumber,
      category: readValue(row, headerIndexes.category),
      subcategory: readValue(row, headerIndexes.subcategory),
      question_name: readValue(row, questionNameIndex),
      question_text: readValue(row, headerIndexes.question_text),
      choice_1: readValue(row, headerIndexes.choice_1),
      choice_2: readValue(row, headerIndexes.choice_2),
      choice_3: readValue(row, headerIndexes.choice_3),
      choice_4: readValue(row, headerIndexes.choice_4),
      correct_choice: readValue(row, headerIndexes.correct_choice),
      explanation: readValue(row, headerIndexes.explanation)
    });

    sequenceNumber += 1;
  }

  return mappedRows;
}

function createHeaderIndexMap(headers: string[]): Record<TemplateColumn, number> {
  return TEMPLATE_COLUMNS.reduce(
    (accumulator, column) => {
      accumulator[column] = headers.indexOf(column);
      return accumulator;
    },
    {} as Record<TemplateColumn, number>
  );
}

function readValue(row: string[], index: number): string | undefined {
  return row[index];
}

function isBlankRow(row: string[]): boolean {
  return row.every((value) => value.trim() === "");
}
