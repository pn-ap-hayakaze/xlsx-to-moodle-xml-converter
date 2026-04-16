import { QuestionRow } from "../types/question";
import { buildCategoryPath } from "./buildCategoryPath";
import { toMoodleQuestion } from "./toMoodleQuestion";
import { xmlEscape } from "../util/xml";

export function buildQuizXml(questions: QuestionRow[]): string {
  const lines: string[] = ['<?xml version="1.0" encoding="UTF-8"?>', "<quiz>"];
  let currentCategoryPath: string | undefined;

  for (const question of questions) {
    const categoryPath = buildCategoryPath(question.category, question.subcategory);
    if (currentCategoryPath !== categoryPath) {
      lines.push(renderCategoryQuestion(categoryPath));
      currentCategoryPath = categoryPath;
    }

    lines.push(toMoodleQuestion(question));
  }

  lines.push("</quiz>");
  return `${lines.join("\n")}\n`;
}

function renderCategoryQuestion(categoryPath: string): string {
  return [
    "  <question type=\"category\">",
    "    <category>",
    `      <text>$course$/${xmlEscape(categoryPath)}</text>`,
    "    </category>",
    "  </question>"
  ].join("\n");
}
