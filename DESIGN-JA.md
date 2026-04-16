# DESIGN-JA

## 1. 目的

本ドキュメントは、ExcelファイルまたはGoogleスプレッドシートをMoodle XMLへ変換するツールのMVP実装に向けた設計方針を定義する。

MVPでは次に注力する。

- Linux上でのローカルCLI実行
- TypeScript実装
- Googleスプレッドシート入力の先行対応
- Moodle問題バンクXMLの出力

## 2. 設計目標

- 初期版を小さく保ち、社内運用担当が扱いやすい構成にする
- 固定テンプレートにより運用上の曖昧さを減らす
- 取得、解析、検証、変換、出力の責務を分離する
- 将来のExcel対応やDocker対応を追加しやすくする
- 行単位の失敗はwarningレポートとして回復可能にする

## 3. MVPのシステム境界

### 3.1 MVPで対応する範囲
- 「リンクを知っている人が閲覧可能」なGoogleスプレッドシート入力
- 1回の実行で1シートのみ処理
- 1行を1問として処理
- 多肢選択問題の生成
- 単一正答のみ
- warningのCSV/JSON出力

### 3.2 MVPで対応しない範囲
- Excel入力
- 1回の実行での複数シート処理
- 複数正答
- HTMLリッチコンテンツ
- 画像埋め込み
- Moodleへの直接アップロード
- Docker完結の実行環境

## 4. 実行モデル

本ツールはCLIコマンドとして動作する。

想定利用例:

```bash
node dist/index.js \
  --input "https://docs.google.com/spreadsheets/d/<spreadsheet-id>/edit#gid=<gid>" \
  --output-dir "./out"
```

実行フローは次の通り。

1. CLI引数を解析する
2. 入力種別を判定する
3. 入力元データを取得する
4. 行データを内部レコードへ変換する
5. 各行をバリデーションする
6. 有効行をMoodle XML問題へ変換する
7. XMLとwarningレポートを書き出す
8. プロセスの終了コードを返す

## 5. 入力設計

### 5.1 入力種別
長期的には次の2種類の入力に対応する。

- GoogleスプレッドシートURL
- ローカルExcelファイルパス

MVPではGoogleスプレッドシートURLのみ実装する。

### 5.2 Googleスプレッドシート入力方針
入力URLは、認証なしで閲覧可能なスプレッドシートを対象とする。

実装では、次のような一般的なGoogle Sheets URL形式を受け付ける。

- `https://docs.google.com/spreadsheets/d/<spreadsheet-id>/edit#gid=<gid>`
- `https://docs.google.com/spreadsheets/d/<spreadsheet-id>/edit`

### 5.3 1シート処理ルール
1回の実行で処理するのは1シートのみとする。

入力URLに `gid` が含まれている場合は、そのシートを処理する。

入力URLに `gid` が含まれていない場合は、先頭シートを処理対象とする。

## 6. Googleスプレッドシート取得設計

### 6.1 取得戦略
MVPでは認証付きGoogle APIではなく、Google Sheetsのエクスポートエンドポイントを利用する。

推奨手順:

1. 入力URLからスプレッドシートIDを抽出する
2. `gid` があれば抽出する
3. CSVエクスポートURLを組み立てる
4. HTTPSでCSVテキストを取得する
5. CSV行をレコードへ変換する

想定URL形式:

```text
https://docs.google.com/spreadsheets/d/<spreadsheet-id>/export?format=csv&gid=<gid>
```

`gid` が取得できない場合は、先頭シートのエクスポート動作を利用してもよい。

### 6.2 CSV取得を採用する理由
- OAuth設定が不要
- 決定済みの公開リンク運用と相性がよい
- MVPではSheets APIのJSONより実装が簡単
- 固定テンプレート要件と相性がよい

### 6.3 スプレッドシート名の解決
出力ファイル名にはスプレッドシート名を使う。

推奨解決順:

1. 認証不要で取得可能なHTMLページまたはメタデータ相当からタイトルを解決する
2. 取得できない場合はスプレッドシートIDへフォールバックする
3. ファイル名として安全な文字列へ正規化する

このフォールバックは実装上の安全策であり、製品仕様としてはスプレッドシート名ベースの出力を目指す。

## 7. スプレッドシートテンプレート設計

### 7.1 固定列
入力シートは次の列を持つ前提とする。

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

### 7.2 列ルール
- MVPではヘッダー名を完全一致で判定する
- 必要ヘッダーが揃っていれば列順は問わない
- 余分な未知の列は無視する
- 末尾の空行は無視する

### 7.3 必須列
各行において次は必須とする。

- `category`
- `question_name`
- `question_text`
- `choice_1`
- `choice_2`
- `choice_3`
- `choice_4`
- `correct_choice`

### 7.4 任意列
- `subcategory`
- `explanation`

## 8. 内部データモデル

### 8.1 生行モデル
CSVパーサは、入力ヘッダーに近い形の生行データを出力する。

例:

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

### 8.2 正規化後モデル
トリムと正規化を経た後、より厳密な内部モデルへ変換する。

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

### 8.3 Warningモデル

```ts
type WarningRecord = {
  rowNumber: number;
  code: string;
  message: string;
  column?: string;
  questionName?: string;
};
```

## 9. バリデーション設計

### 9.1 バリデーション範囲
MVPではバリデーションを意図的に小さく保つ。

対象:

- 必須項目の存在確認
- `correct_choice` の許容値確認
- 行単位の基本整合性確認

### 9.2 バリデーションルール
- バリデーション前に前後空白をトリムする
- 空文字は未入力として扱う
- `correct_choice` は `①` `②` `③` `④` のみ許容する
- 必須項目が欠けている行はスキップする
- `correct_choice` が不正な行はスキップする

### 9.3 バリデーション結果
不正な行ごとに1件以上のwarningを生成する。

warning記録後も、次の行の処理を継続する。

## 10. カテゴリパス設計

### 10.1 構築ルール
Moodleカテゴリパスは次から組み立てる。

- `category`
- `subcategory` が存在する場合はその値

両方ある場合:

```text
<category>/<subcategory>
```

`subcategory` が空の場合:

```text
<category>
```

### 10.2 スラッシュの扱い
- 各項目に既存の `/` 階層が含まれている場合は保持する
- 正規化時に空のパス区切りは除去する
- 先頭末尾の `/` は除去する

例:

- `category = English/Grammar`
- `subcategory = Beginner`
- 最終カテゴリパス = `English/Grammar/Beginner`

## 11. Moodle XML生成設計

### 11.1 出力構造
生成XMLはMoodleのクイズ問題バンク取込形式を採用する。

上位構造:

```xml
<quiz>
  <question type="category">...</question>
  <question type="multichoice">...</question>
  ...
</quiz>
```

### 11.2 カテゴリ出力方針
推奨動作:

- カテゴリパスが変わるタイミングでカテゴリノードを出力する
- 出現順でカテゴリを扱う
- 同一カテゴリ内では元の行順を維持する

### 11.3 多肢選択問題へのマッピング
有効行1件を `multichoice` 問題1件へ変換する。

対応:

- `question_name` -> 問題名
- `question_text` -> 問題文
- `choice_1..choice_4` -> 各解答ノード
- `correct_choice` -> 1件のみ `100%`
- その他の選択肢 -> `0%`
- `explanation` -> 一般フィードバック相当
- 配点 -> `1.0`

### 11.4 テキスト形式
すべてのテキスト項目はプレーンテキストとして出力する。

XMLエスケープ対象:

- `&`
- `<`
- `>`
- `"`
- `'`

### 11.5 正答マッピング

- `①` -> 1番目の選択肢に `100`
- `②` -> 2番目の選択肢に `100`
- `③` -> 3番目の選択肢に `100`
- `④` -> 4番目の選択肢に `100`

それ以外の選択肢は `0` とする。

## 12. Warningレポート設計

### 12.1 出力ファイル
次のwarning出力を行う。

- `{input-file-name}_warnings.csv`
- `{input-file-name}_warnings.json`

### 12.2 CSVスキーマ
推奨列:

- `row_number`
- `code`
- `message`
- `column`
- `question_name`

### 12.3 JSONスキーマ
推奨形式:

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

### 12.4 Warningコード
初期コード候補:

- `MISSING_REQUIRED_FIELD`
- `INVALID_CORRECT_CHOICE`
- `ROW_PARSE_ERROR`

## 13. 出力ファイル設計

### 13.1 ファイル名

- XML: `{input-file-name}_output.xml`
- CSV: `{input-file-name}_warnings.csv`
- JSON: `{input-file-name}_warnings.json`

### 13.2 出力先ディレクトリ
出力先ディレクトリはCLI引数で指定する。

ディレクトリが存在しない場合の動作候補:

- 自動作成する
- 明確な致命的エラーとして失敗する

MVPでは、運用負荷を減らすため自動作成を推奨する。

### 13.3 ファイル名の正規化
ファイル名の元になる文字列は、ファイルシステム上安全な値へ正規化する。

推奨処理:

- `/` と `\` を `_` に置換する
- 前後空白を除去する
- 必要に応じて連続空白を整理する

## 14. CLI設計

### 14.1 最低限の引数

- `--input <url-or-path>`
- `--output-dir <directory>`

### 14.2 推奨する任意引数

- `--sheet-gid <gid>`
- `--log-level <info|warn|debug>`

`--sheet-gid` は、入力URLに `gid` が含まれない場合の手動上書き用とする。

### 14.3 終了コード
推奨動作:

- `0`: warningを含めて正常完了
- `1`: 出力生成まで到達できない致命的失敗

## 15. 推奨モジュール構成

推奨ソース構成:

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

### 15.1 責務分割
- `cli`: 引数解析
- `input`: 外部入力処理
- `parse`: テキストから行データへの変換
- `validate`: 行バリデーション
- `transform`: Moodle向け変換
- `output`: ファイル出力
- `types`: 共有型定義

## 16. エラーハンドリング設計

### 16.1 回復可能エラー
- 行内の必須値不足
- 正答記号の不正
- 全体処理継続が可能な行単位不整合

これらはwarningとして扱い、処理全体は止めない。

### 16.2 致命的エラー
- 入力URL形式が不正
- スプレッドシート取得失敗
- シート解釈不能なCSV解析失敗
- 出力書き込み失敗

これらは実行を停止し、非0終了コードを返す。

## 17. テスト設計

### 17.1 単体テスト対象
- Google Sheets URL解析
- カテゴリパス構築
- `correct_choice` のマッピング
- 必須項目バリデーション
- XMLエスケープ
- 出力ファイル名生成

### 17.2 結合テスト対象
- サンプルデータからの正常変換
- 不正行を含むwarning出力
- XML構造のスナップショット検証

### 17.3 フィクスチャ方針
小さく決定的なフィクスチャを使う。

- 完全に正常な行
- 必須項目欠落行
- `correct_choice` 不正行
- 複数カテゴリパス混在データ

## 18. 将来拡張の設計メモ

### 18.1 Excel対応
ローカル `.xlsx` 入力用アダプタを追加し、バリデーション層とXML生成層は流用する。

### 18.2 Docker対応
ローカルCLIの挙動が安定した後に、CLI実行環境をDockerで包む。

### 18.3 Moodleアップロード対応
変換ロジックへ直接混ぜず、後段の転送処理として分離追加する。

## 19. 未確定事項

次は、実装時に選定するまで意図的に未確定とする。

- CSV解析ライブラリとXML生成ライブラリの具体選定
- 認証なしでスプレッドシート名を取得する厳密手法
- 出力先ディレクトリ自動作成の最終仕様
- `explanation` やフィードバック系XMLノードの最終構成
