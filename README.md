# CSV Diff Local

A dependency-free, local-first tool for comparing two CSV exports by a single or composite key. Built for data analysts who need explainable changes before importing a new export.

## Run in a browser

Download the source archive, extract it, and open `index.html`. It needs no server, account, API key, or internet connection. Click **Try sample data**, select `code`, then **Compare**. For your own data, choose the before and after files, encoding and delimiter, read the headers and select the key column(s).

Supports UTF-8 and Windows-1251, commas, semicolons and tabs. To compare Excel data, export both sheets as CSV first. Native XLSX is not supported. The browser accepts files up to 10 MiB each.

## What it reports

- Added, removed, changed and unchanged records, compared by exact text keys.
- Field-level differences with record numbers.
- Duplicate key groups on either side, excluded from automatic matching.
- Records lacking any part of their key, excluded from automatic matching.
- Added and removed columns separately from value differences.

Leading zeroes, spaces, empty strings, literal NULL and zero remain distinct. Header order and row order do not affect matching. Blank physical lines outside quoted fields are ignored. Record numbers count parsed nonblank CSV records including the header, not physical file lines. Quoted newlines and escaped quotes are supported. Renamed columns are not automatically paired. "Unchanged" means the shared non-key fields match; when columns change, review the schema flags separately. An empty key component blocks matching; whitespace is literal. Duplicate groups are never silently merged.

The JSON report includes original values and may be sensitive; save it only to an authorized location. No CSV formula evaluation or spreadsheet conversion is performed. The browser shows up to 50 detail entries per category; the downloadable JSON includes all entries.

## Command line

Node.js 18+ (no npm install):
```sh
node cli.js examples/before.csv examples/after.csv --key code > report.json
node --test tests/core.test.js
```
For a composite key: `--key code,period`. Optional flags: `--delimiter semicolon`, `--encoding windows-1251`. Column names containing commas can be selected in the browser rather than CLI. A parse or key error produces a nonzero exit code; input files are never modified.

## Example

The synthetic fixtures have 6 before and 4 after rows. Expected: 1 unchanged, 1 added, 1 removed, 1 changed, 1 duplicate-key group (2 before rows, 1 after row), and 1 before row with a missing key.

## Privacy and limitations

All comparison happens in the user's browser or local Node.js process. No network calls, telemetry, account or remote processing. Use trusted copies of data and verify the meaning of key columns before relying on the report. This is a new v0.1.0 release candidate, with no established adoption or external contributor history. It is not designed for very large datasets, SQL databases, fuzzy matching or automated updates.

## Maintenance

File a reproducible issue with synthetic inputs, expected result and actual result. Never include customer or personal data. Tests should accompany changes to CSV parsing and reconciliation. The proposed MIT license is included in this publication candidate; it takes effect when the owner approves distribution.

Optional browser smoke checks: `python3 tests/browser_test.py` with Python Playwright and its Chromium installed (or set `CHROMIUM_PATH` to an installed Chromium executable). They exercise the browser UI with synthetic CSV files; the core unit tests require only Node.
