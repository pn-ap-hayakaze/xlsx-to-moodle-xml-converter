# xlsx-to-moodle-xml-converter

ローカルの `.xlsx` ファイルを Moodle の問題バンク用 XML に変換する CLI ツールです。

現在のMVPでは、次に対応しています。

- 入力: ローカル `.xlsx`
- 出力: Moodle XML
- 問題形式: 多肢選択
- 正答形式: 単一正答
- warning出力: CSV / JSON

## 動作環境

- Linux
- Node.js
- npm

## セットアップ

リポジトリ直下で依存関係をインストールします。

```bash
npm install
```

ビルドします。

```bash
npm run build
```

## CLI実行手順

基本形:

```bash
node dist/src/index.js --input ./input.xlsx --output-dir ./out
```

特定シートを指定する場合:

```bash
node dist/src/index.js --input ./input.xlsx --sheet-name Sheet1 --output-dir ./out
```

ログレベルを指定する場合:

```bash
node dist/src/index.js --input ./input.xlsx --output-dir ./out --log-level info
```

## CLI引数

- `--input`: 入力する `.xlsx` ファイルパス
- `--output-dir`: 出力先ディレクトリ
- `--sheet-name`: 対象ワークシート名。未指定時は先頭シートを使用
- `--log-level`: `info` / `warn` / `debug`

## 入力テンプレート

`.xlsx` の対象シートは、次の列を持つ前提です。

| 列名 | 必須 | 説明 |
| --- | --- | --- |
| `category` | Yes | Moodleカテゴリの親階層 |
| `subcategory` | No | `category` 配下の子カテゴリ |
| `question_text` | Yes | 問題文 |
| `choice_1` | Yes | 選択肢1 |
| `choice_2` | Yes | 選択肢2 |
| `choice_3` | Yes | 選択肢3 |
| `choice_4` | Yes | 選択肢4 |
| `correct_choice` | Yes | `①` / `②` / `③` / `④` |
| `explanation` | No | 解説文。セル内改行は `<br />` に変換して出力 |

補足:

- 1シート = 1問題一覧
- 1行 = 1問
- 列順は固定でなくてもよいですが、列名は一致している必要があります
- 問題名は入力不要です。Moodle上の問題名は行番号から `Q0002` のように自動生成します
- `choice_1` から `choice_4` はすべて必須です
- `explanation` のセル内改行は XML 出力時に `<br />` へ変換します

## 出力ファイル

出力先ディレクトリには次のファイルが生成されます。

- `{input-file-name}_output.xml`
- `{input-file-name}_warnings.csv`
- `{input-file-name}_warnings.json`

例:

- 入力: `input.xlsx`
- 出力:
  - `input_output.xml`
  - `input_warnings.csv`
  - `input_warnings.json`

## テスト

```bash
npm test
```

## 注意事項

- 現在のMVPでは `.xlsx` のみ対応です
- `.xls` や `.csv` は未対応です
- HTML装飾、画像、数式、複数正答には未対応です
- 不正な行はスキップし、warningレポートに記録します

## 関連ドキュメント

- [REQUIREMENTS.md](./REQUIREMENTS.md)
- [REQUIREMENTS-JA.md](./REQUIREMENTS-JA.md)
- [DESIGN.md](./DESIGN.md)
- [DESIGN-JA.md](./DESIGN-JA.md)
