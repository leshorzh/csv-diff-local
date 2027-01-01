# Release candidate verification

- Node.js: 15/15 core unit tests passed on Windows and in the cloud environment (including 100 deterministic row-accounting cases).
- CLI: output for both example files is byte-identical to examples/report.json; invalid key returns exit 1 with a clear error.
- node --check: core.js, ui.js, cli.js passed.
- The synthetic example was checked manually in Chrome. The automated browser smoke test in tests/browser_test.py is prepared but has not been run successfully; no automated browser UI pass is claimed.
- Synthetic inputs only. No telemetry code, no proprietary materials. The repository has been published on GitHub under the MIT license.
