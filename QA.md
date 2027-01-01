# Release candidate verification

- Node 24.24.0: 15/15 core unit tests passed (including 100 deterministic row-accounting cases).
- CLI: output for both example files is byte-identical to examples/report.json; invalid key returns exit 1 with a clear error.
- node --check: core.js, ui.js, cli.js passed.
- Browser smoke test prepared in tests/browser_test.py. Execution not yet verified: the selected environment's Chromium executable is unavailable; local web server could not be reached from the browser. Do not claim browser UI tests passed.
- Synthetic inputs only. No external actions, no telemetry code, no proprietary materials. No repository has yet been published.
