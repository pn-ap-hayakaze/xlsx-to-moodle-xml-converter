import { QuestionRow } from "../types/question";
import { wrapInCdata, xmlEscape, xmlEscapeWithBr } from "../util/xml";

const CORRECT_CHOICE_INDEX: Record<QuestionRow["correctChoice"], number> = {
  "①": 0,
  "②": 1,
  "③": 2,
  "④": 3
};

export function toMoodleQuestion(question: QuestionRow): string {
  const correctIndex = CORRECT_CHOICE_INDEX[question.correctChoice];
  const answers = question.choices
    .map((choice, index) => {
      const fraction = index === correctIndex ? "100" : "0";

      return [
        `    <answer fraction="${fraction}" format="plain_text">`,
        `      <text>${xmlEscape(choice)}</text>`,
        "      <feedback format=\"plain_text\">",
        "        <text></text>",
        "      </feedback>",
        "    </answer>"
      ].join("\n");
    })
    .join("\n");

  const feedback = question.explanation
    ? [
        "    <generalfeedback format=\"html\">",
        `      <text>${wrapInCdata(xmlEscapeWithBr(question.explanation))}</text>`,
        "    </generalfeedback>"
      ].join("\n")
    : [
        "    <generalfeedback format=\"html\">",
        "      <text></text>",
        "    </generalfeedback>"
      ].join("\n");

  return [
    "  <question type=\"multichoice\">",
    "    <name>",
    `      <text>${xmlEscape(question.questionName)}</text>`,
    "    </name>",
    "    <questiontext format=\"plain_text\">",
    `      <text>${xmlEscape(question.questionText)}</text>`,
    "    </questiontext>",
    feedback,
    "    <defaultgrade>1.0</defaultgrade>",
    "    <single>true</single>",
    "    <shuffleanswers>0</shuffleanswers>",
    "    <answernumbering>123</answernumbering>",
    answers,
    "  </question>"
  ].join("\n");
}
