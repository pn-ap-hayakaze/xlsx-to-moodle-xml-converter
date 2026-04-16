# DESIGN

## 1. Purpose

This document defines the implementation-oriented design for the MVP of the Excel file or Google Spreadsheet to Moodle XML converter.

The MVP focuses on:

- local CLI execution on Linux
- TypeScript implementation
- Google Spreadsheet input first
- Moodle question bank XML output

## 2. Design Goals

- Keep the first version small and operable for internal operations staff
- Use a fixed spreadsheet template to reduce ambiguity
- Separate fetch, parse, validate, transform, and write responsibilities
- Make future extension to Excel input and Docker packaging straightforward
- Keep row-level failures recoverable through warning reports

## 3. MVP System Boundary

### 3.1 Supported in MVP
- Public Google Spreadsheet input with "anyone with the link can view"
- One sheet processed per execution
- One row mapped to one question
- Multiple-choice question generation
- Single correct answer only
- Warning CSV and JSON output

### 3.2 Not Supported in MVP
- Excel input
- Multiple sheet processing in one run
- Multiple correct answers
- HTML-rich content
- Image embedding
- Direct upload to Moodle
- Docker runtime packaging

## 4. Execution Model

The tool runs as a CLI command.

Example target usage:

```bash
node dist/index.js \
  --input "https://docs.google.com/spreadsheets/d/<spreadsheet-id>/edit#gid=<gid>" \
  --output-dir "./out"
```

The runtime flow is:

1. Parse CLI arguments
2. Detect input type
3. Fetch source data
4. Parse rows into internal records
5. Validate each row
6. Convert valid rows into Moodle XML questions
7. Write XML and warning reports
8. Return process exit status

## 5. Input Design

### 5.1 Input Types
The long-term design supports two input types:

- Google Spreadsheet URL
- local Excel file path

The MVP implements only Google Spreadsheet URL input.

### 5.2 Google Spreadsheet Input Policy
The input URL must reference a spreadsheet that is viewable without authentication for a user who has the link.

The implementation should accept URLs in standard Google Sheets formats such as:

- `https://docs.google.com/spreadsheets/d/<spreadsheet-id>/edit#gid=<gid>`
- `https://docs.google.com/spreadsheets/d/<spreadsheet-id>/edit`

### 5.3 One-Sheet Processing Rule
One execution processes one sheet only.

If the input URL includes `gid`, that sheet is processed.

If the input URL does not include `gid`, the default first sheet is processed.

## 6. Google Spreadsheet Fetch Design

### 6.1 Fetch Strategy
The MVP uses Google Sheets export endpoints instead of authenticated Google APIs.

Recommended approach:

1. Parse spreadsheet ID from the input URL
2. Parse `gid` if present
3. Build a CSV export URL
4. Download CSV text over HTTPS
5. Parse CSV rows into records

Expected export pattern:

```text
https://docs.google.com/spreadsheets/d/<spreadsheet-id>/export?format=csv&gid=<gid>
```

If `gid` is not available, the implementation may use the default sheet export behavior.

### 6.2 Reason for CSV Fetch
- No OAuth setup is required
- Works with the decided public-link access model
- Easier to parse in the MVP than Sheets API JSON responses
- Matches the fixed-template requirement well

### 6.3 Spreadsheet Name Resolution
The output filename should use the spreadsheet name.

Recommended resolution order:

1. Resolve spreadsheet title from the spreadsheet HTML page or metadata endpoint if available without authentication
2. If not available, fall back to spreadsheet ID
3. Sanitize the resolved name for filesystem-safe output

This fallback is an implementation safeguard; product behavior still targets spreadsheet-name-based output.

## 7. Spreadsheet Template Design

### 7.1 Fixed Columns
The source sheet must contain the following columns:

- `category`
- `subcategory`
- `question_name`
- `question_text`
- `choice_1`
- `choice_2`
- `choice_3`
- `choice_4`
- `correct_choice`
- `explanation`

### 7.2 Column Rules
- Header names are matched exactly in the MVP
- Column order is not required as long as all expected headers exist
- Unknown extra columns are ignored
- Empty trailing rows are ignored

### 7.3 Required Fields
The following fields are required per row:

- `category`
- `question_name`
- `question_text`
- `choice_1`
- `choice_2`
- `choice_3`
- `choice_4`
- `correct_choice`

### 7.4 Optional Fields
- `subcategory`
- `explanation`

## 8. Internal Data Model

### 8.1 Raw Row Model
The CSV parser outputs a raw row shape close to the input headers.

Example:

```ts
type RawQuestionRow = {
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
```

### 8.2 Normalized Row Model
After trimming and normalization, the tool converts raw rows into a stricter internal model.

```ts
type QuestionRow = {
  rowNumber: number;
  category: string;
  subcategory?: string;
  questionName: string;
  questionText: string;
  choices: [string, string, string, string];
  correctChoice: "①" | "②" | "③" | "④";
  explanation?: string;
};
```

### 8.3 Warning Model

```ts
type WarningRecord = {
  rowNumber: number;
  code: string;
  message: string;
  column?: string;
  questionName?: string;
};
```

## 9. Validation Design

### 9.1 Validation Scope
The MVP keeps validation intentionally small.

Validation checks:

- required field presence
- allowed `correct_choice` values
- row-level basic consistency

### 9.2 Validation Rules
- Trim leading and trailing whitespace before validation
- Treat empty string as missing
- Accept only `①`, `②`, `③`, `④` for `correct_choice`
- Skip row if any required field is missing
- Skip row if `correct_choice` is invalid

### 9.3 Validation Output
Each invalid row creates exactly one or more warning records.

The converter continues processing the next row after recording the warning.

## 10. Category Path Design

### 10.1 Construction Rule
The Moodle category path is built from:

- `category`
- `subcategory` if present

If both are present:

```text
<category>/<subcategory>
```

If `subcategory` is empty:

```text
<category>
```

### 10.2 Slash Handling
- Existing slash-separated hierarchy in either field is preserved
- Empty path segments should be removed during normalization
- Leading and trailing slash characters should be trimmed

Example:

- `category = English/Grammar`
- `subcategory = Beginner`
- final category path = `English/Grammar/Beginner`

## 11. Moodle XML Generation Design

### 11.1 Output Structure
The generated XML uses Moodle quiz question bank import format.

High-level structure:

```xml
<quiz>
  <question type="category">...</question>
  <question type="multichoice">...</question>
  ...
</quiz>
```

### 11.2 Category Emission Strategy
Recommended behavior:

- Emit category nodes when the category path changes
- Group questions by encountered category path order
- Preserve source row order within the same category

### 11.3 Multiple-Choice Question Mapping
Each valid row becomes one `multichoice` question.

Mapping:

- `question_name` -> question name
- `question_text` -> question text
- `choice_1..choice_4` -> answer nodes
- `correct_choice` -> one answer with `100%`
- remaining answers -> `0%`
- `explanation` -> general feedback or equivalent field
- default mark -> `1.0`

### 11.4 Text Format
All textual fields are exported as plain text.

XML escaping must be applied for characters such as:

- `&`
- `<`
- `>`
- `"`
- `'`

### 11.5 Correct Answer Mapping

- `①` -> first choice gets `100`
- `②` -> second choice gets `100`
- `③` -> third choice gets `100`
- `④` -> fourth choice gets `100`

All other choices get `0`.

## 12. Warning Report Design

### 12.1 Output Files
The tool writes:

- `{input-file-name}_warnings.csv`
- `{input-file-name}_warnings.json`

### 12.2 CSV Schema
Recommended CSV columns:

- `row_number`
- `code`
- `message`
- `column`
- `question_name`

### 12.3 JSON Schema
Recommended shape:

```json
[
  {
    "rowNumber": 12,
    "code": "MISSING_REQUIRED_FIELD",
    "message": "question_text is empty",
    "column": "question_text",
    "questionName": "Q-001"
  }
]
```

### 12.4 Warning Codes
Recommended initial warning codes:

- `MISSING_REQUIRED_FIELD`
- `INVALID_CORRECT_CHOICE`
- `ROW_PARSE_ERROR`

## 13. Output File Design

### 13.1 File Names

- XML: `{input-file-name}_output.xml`
- CSV: `{input-file-name}_warnings.csv`
- JSON: `{input-file-name}_warnings.json`

### 13.2 Output Directory
The output directory is specified with CLI arguments.

If the directory does not exist, the implementation may:

- create it automatically, or
- fail with a clear fatal error

The preferred MVP behavior is automatic creation to reduce operator friction.

### 13.3 Filename Sanitization
The filename source must be sanitized to avoid invalid filesystem characters.

Recommended treatment:

- replace `/` and `\` with `_`
- trim surrounding whitespace
- collapse repeated spaces if needed

## 14. CLI Design

### 14.1 Minimum Arguments

- `--input <url-or-path>`
- `--output-dir <directory>`

### 14.2 Recommended Optional Arguments

- `--sheet-gid <gid>`
- `--log-level <info|warn|debug>`

`--sheet-gid` allows manual override when the input URL does not include `gid`.

### 14.3 Exit Codes
Recommended behavior:

- `0`: completed successfully, including runs with warnings
- `1`: fatal failure that prevented output generation

## 15. Proposed Module Structure

Recommended source layout:

```text
src/
  cli/
    parseArgs.ts
  input/
    detectInputType.ts
    googleSheets/
      parseGoogleSheetsUrl.ts
      fetchSheetCsv.ts
      resolveSpreadsheetName.ts
  parse/
    parseCsv.ts
    mapRows.ts
  validate/
    validateRow.ts
  transform/
    buildCategoryPath.ts
    toMoodleQuestion.ts
    buildQuizXml.ts
  output/
    writeXml.ts
    writeWarningsCsv.ts
    writeWarningsJson.ts
  types/
    question.ts
    warning.ts
  index.ts
```

### 15.1 Responsibility Split
- `cli`: argument parsing
- `input`: external source handling
- `parse`: text-to-row conversion
- `validate`: row validation
- `transform`: Moodle-oriented mapping
- `output`: file writing
- `types`: shared internal contracts

## 16. Error Handling Design

### 16.1 Recoverable Errors
- row missing required values
- invalid correct choice marker
- malformed row content that still allows process continuation

These produce warnings and do not stop the whole run.

### 16.2 Fatal Errors
- invalid input URL format
- spreadsheet download failure
- CSV parse failure that prevents sheet interpretation
- output write failure

These stop execution and return a non-zero exit code.

## 17. Testing Design

### 17.1 Unit Test Targets
- Google Sheets URL parsing
- category path construction
- `correct_choice` mapping
- required field validation
- XML escaping
- output filename generation

### 17.2 Integration Test Targets
- successful conversion from sample CSV-equivalent sheet data
- warning output when rows are invalid
- XML structure snapshot testing

### 17.3 Fixture Strategy
Use small deterministic fixtures that represent:

- fully valid rows
- missing required field rows
- invalid `correct_choice` rows
- mixed category paths

## 18. Future Extension Design Notes

### 18.1 Excel Support
Add an input adapter for local `.xlsx` files without changing validation or XML generation layers.

### 18.2 Docker Support
Wrap the CLI runtime in Docker after the local CLI behavior is stable.

### 18.3 Moodle Upload Support
Add a separate post-processing or transport layer rather than coupling upload logic directly into conversion logic.

## 19. Open Items

The following items remain intentionally open until implementation detail is chosen:

- exact package selection for CSV parsing and XML generation
- exact strategy for resolving spreadsheet title without authentication
- whether to auto-create output directories
- exact XML node set for explanation and feedback fields based on Moodle import verification
