import * as XLSX from "xlsx";
import { parseArgs } from "../src/cli/parseArgs";
import { detectInputType } from "../src/input/detectInputType";
import { readWorksheetRows } from "../src/input/localXlsx/readWorksheetRows";
import { mapRows } from "../src/parse/mapRows";
import { buildQuizXml } from "../src/transform/buildQuizXml";
import { buildCategoryPath } from "../src/transform/buildCategoryPath";
import { sanitizeFileName } from "../src/util/fileName";
import { validateRow } from "../src/validate/validateRow";

void run();

async function run(): Promise<void> {
  const tests: Array<[string, () => void]> = [
    ["parseArgs handles local xlsx options", testParseArgs],
    ["detectInputType recognizes local xlsx input", testDetectInputType],
    ["readWorksheetRows returns string rows from workbook", testReadWorksheetRows],
    ["mapRows and validateRow convert a valid row without question_name", testMapAndValidateValidRow],
    ["validateRow produces warnings for missing and invalid values", testValidateInvalidRow],
    ["buildCategoryPath normalizes slashes", testBuildCategoryPath],
    ["buildQuizXml emits categories and multichoice answers", testBuildQuizXml],
    ["sanitizeFileName replaces unsafe characters", testSanitizeFileName]
  ];

  let failures = 0;

  for (const [name, testFn] of tests) {
    try {
      testFn();
      console.log(`PASS ${name}`);
    } catch (error) {
      failures += 1;
      console.error(`FAIL ${name}`);
      console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    }
  }

  if (failures > 0) {
    throw new Error(`${failures} test(s) failed.`);
  }

  console.log(`All ${tests.length} test(s) passed.`);
}

function testParseArgs(): void {
  const parsed = parseArgs(["--input", "./input.xlsx", "--sheet-name", "Quiz", "--output-dir", "./out"]);

  assertEqual(parsed.input, "./input.xlsx");
  assertEqual(parsed.sheetName, "Quiz");
  assertEqual(parsed.outputDir, "./out");
}

function testDetectInputType(): void {
  assertEqual(detectInputType("./input.xlsx"), "local-xlsx");
  assertEqual(detectInputType("./input.csv"), "unsupported");
}

function testReadWorksheetRows(): void {
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet([
    ["category", "question_text", "choice_1", "choice_2", "choice_3", "choice_4", "correct_choice"],
    ["English", "Question", "A", "B", "C", "D", "①"]
  ]);

  XLSX.utils.book_append_sheet(workbook, worksheet, "Quiz");
  const rows = readWorksheetRows(workbook, "Quiz");

  assertDeepEqual(rows, [
    ["category", "question_text", "choice_1", "choice_2", "choice_3", "choice_4", "correct_choice"],
    ["English", "Question", "A", "B", "C", "D", "①"]
  ]);
}

function testMapAndValidateValidRow(): void {
  const rows = [
    ["category", "subcategory", "question_text", "choice_1", "choice_2", "choice_3", "choice_4", "correct_choice", "explanation"],
    ["English", "Beginner", "What is 2+2?", "3", "4", "5", "6", "②", "Because 2+2 is 4"]
  ];

  const mapped = mapRows(rows);
  const validated = validateRow(mapped[0]);

  if (!validated.question) {
    throw new Error("Expected validated question to exist.");
  }

  assertEqual(validated.warnings.length, 0);
  assertEqual(validated.question.questionName, "Q0001");
  assertEqual(validated.question.correctChoice, "②");
}

function testValidateInvalidRow(): void {
  const result = validateRow({
    rowNumber: 5,
    sequenceNumber: 1,
    category: "English",
    question_text: "",
    choice_1: "A",
    choice_2: "B",
    choice_3: "C",
    choice_4: "D",
    correct_choice: "⑤"
  });

  assertEqual(result.question, undefined);
  assertEqual(result.warnings.length, 2);
  assertEqual(result.warnings[0].code, "MISSING_REQUIRED_FIELD");
  assertEqual(result.warnings[1].code, "INVALID_CORRECT_CHOICE");
  assertEqual(result.warnings[0].questionName, "Q0001");
}

function testBuildCategoryPath(): void {
  const path = buildCategoryPath("/English/Grammar/", "/ Beginner /");
  assertEqual(path, "English/Grammar/Beginner");
}

function testBuildQuizXml(): void {
  const xml = buildQuizXml([
    {
      rowNumber: 2,
      category: "English",
      subcategory: "Grammar",
      questionName: "Q1",
      questionText: "Question text",
      choices: ["A", "B", "C", "D"],
      correctChoice: "③",
      explanation: "Line 1\nLine 2"
    },
    {
      rowNumber: 3,
      category: "English",
      subcategory: "Vocabulary",
      questionName: "Q2",
      questionText: "Another question",
      choices: ["E", "F", "G", "H"],
      correctChoice: "①"
    }
  ]);

  assertIncludes(xml, "<question type=\"category\">");
  assertIncludes(xml, "<text>$course$/English/Grammar</text>");
  assertIncludes(xml, "<question type=\"multichoice\">");
  assertIncludes(xml, "<defaultgrade>1.0</defaultgrade>");
  assertIncludes(xml, "<answer fraction=\"100\" format=\"plain_text\">");
  assertIncludes(xml, "<generalfeedback format=\"html\">");
  assertIncludes(xml, "<text><![CDATA[Line 1<br />Line 2]]></text>");
}

function testSanitizeFileName(): void {
  assertEqual(sanitizeFileName(" Quiz:/Sheet*Name? "), "Quiz__Sheet_Name_");
}

function assertEqual<T>(actual: T, expected: T): void {
  if (actual !== expected) {
    throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

function assertDeepEqual(actual: unknown, expected: unknown): void {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);

  if (actualText !== expectedText) {
    throw new Error(`Expected ${expectedText}, received ${actualText}`);
  }
}

function assertIncludes(value: string, expectedSubstring: string): void {
  if (!value.includes(expectedSubstring)) {
    throw new Error(`Expected string to include ${JSON.stringify(expectedSubstring)}`);
  }
}
