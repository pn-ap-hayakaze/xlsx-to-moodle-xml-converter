# REQUIREMENTS

## 1. Overview

### 1.1 Purpose
Excel file or Google Spreadsheet to Moodle XML converter for internal operations staff.

This tool converts quiz-question data managed in a fixed template into Moodle question bank XML.

### 1.2 Repository
- GitHub repository: `https://github.com/pn-ap-hayakaze/xlsx-to-moodle-xml-converter`

### 1.3 Target Users
- Internal operations staff

### 1.4 Execution Environment
- OS: Linux
- Runtime style: CLI
- Language: TypeScript
- Docker: planned for future support
- MVP target: runs locally as a CLI first

## 2. Scope

### 2.1 MVP Scope
- Input: Google Spreadsheet
- Output: Moodle question bank XML
- Question type: multiple choice
- Answer type: single correct answer only
- Choice count: fixed at 4
- Text format: plain text only

### 2.2 Future Scope
- Excel file input
- Docker-based execution completion
- Additional Moodle question types
- Moodle site auto-upload

## 3. Input Requirements

### 3.1 Supported Input for MVP
- A Google Spreadsheet URL that is viewable by anyone with the link

### 3.2 Data Unit
- One sheet represents one question list
- One row represents one question

### 3.3 Input Method
The tool receives input through CLI arguments.

Example:

```bash
node dist/index.js --input "https://docs.google.com/spreadsheets/d/..." --output-dir "./out"
```

Detailed CLI option names may be finalized during design and implementation.

## 4. Spreadsheet Template

### 4.1 Column Definition
The spreadsheet must use the following fixed template.

| Column name | Required | Description |
| --- | --- | --- |
| `category` | Yes | Top-level Moodle category |
| `subcategory` | No | Child category under `category` |
| `question_name` | Yes | Question name shown in Moodle |
| `question_text` | Yes | Question text |
| `choice_1` | Yes | Choice 1 |
| `choice_2` | Yes | Choice 2 |
| `choice_3` | Yes | Choice 3 |
| `choice_4` | Yes | Choice 4 |
| `correct_choice` | Yes | Correct answer marker |
| `explanation` | No | Feedback / explanation text |

### 4.2 Correct Answer Format
`correct_choice` must be one of the following values:

- `①`
- `②`
- `③`
- `④`

### 4.3 Category Representation
- `category` and `subcategory` are used to construct the Moodle category path
- Slash-separated hierarchy is allowed
- Example:
  - `category = English/Grammar`
  - `subcategory = Beginner`
  - resulting category path: `English/Grammar/Beginner`

## 5. Conversion Requirements

### 5.1 Output Target
- Moodle question bank XML

### 5.2 Question Constraints
- Multiple choice only
- Single correct answer only
- Fixed 4 choices per question
- Default mark is fixed at `1.0`
- Plain text only
- No image support
- No mathematical expression support
- No HTML formatting support

### 5.3 Question Processing Rule
For each row:

1. Validate required fields
2. If valid, convert the row into one Moodle XML question
3. If invalid, skip the row and record a warning

## 6. Validation Requirements

### 6.1 Required Field Check
If any of the following fields is empty, the row is skipped:

- `category`
- `question_name`
- `question_text`
- `choice_1`
- `choice_2`
- `choice_3`
- `choice_4`
- `correct_choice`

### 6.2 Warning Handling
- Conversion continues even when invalid rows exist
- Invalid rows are skipped on a per-question basis
- Warnings are output as reports

## 7. Output Requirements

### 7.1 Generated Files
The tool generates the following files:

- Moodle XML file
- Warning report in CSV format
- Warning report in JSON format

### 7.2 Output File Naming
- XML filename: `{input-file-name}_output.xml`
- Warning CSV filename: `{input-file-name}_warnings.csv`
- Warning JSON filename: `{input-file-name}_warnings.json`

`input-file-name` means:

- for local file input in the future: the local filename
- for Google Spreadsheet input in MVP: the spreadsheet name

### 7.3 Warning Report Content
The warning report should contain at least:

- row number
- skipped reason
- missing or invalid column name
- original question identifier when available

## 8. CLI Requirements

### 8.1 Basic Policy
- The tool is operated entirely from the command line
- Arguments are used to specify input source and output destination

### 8.2 Expected Arguments
Minimum expected arguments:

- `--input`: input source URL or file path
- `--output-dir`: output directory

Additional arguments may be added during implementation as needed.

## 9. Error Handling Requirements

### 9.1 Recoverable Errors
The following are handled as warning-based recoverable errors where possible:

- missing required values in a row
- invalid `correct_choice` value
- row-level data inconsistency

### 9.2 Fatal Errors
The process should fail as a whole when:

- the input source cannot be fetched
- the spreadsheet structure cannot be read
- the output files cannot be written

## 10. Non-Functional Requirements

### 10.1 Operability
- Simple enough for internal operations staff to use from CLI
- Fixed template to reduce operational ambiguity

### 10.2 Maintainability
- Extendable design for future Excel support
- Extendable design for future Moodle auto-upload support
- Extendable design for future additional question types

### 10.3 Portability
- Primary execution environment is Linux
- Docker support is expected after MVP

## 11. Assumptions and Notes

### 11.1 MVP Assumptions
- Only one sheet is processed at a time
- One row maps to one Moodle question
- All question content is plain text

### 11.2 Pending Design Details
The following items are intentionally left to the design/implementation phase:

- exact CLI option schema
- exact method for fetching public Google Spreadsheet data
- XML formatting details per Moodle import expectations
- warning report column schema

## 12. Out of Scope for MVP

- Excel input support
- multi-answer multiple choice
- variable number of choices
- HTML content support
- image embedding
- formula rendering
- direct Moodle upload
- full Docker-based runtime packaging
