# Browser diagnostics

Run `npx playwright install chromium` once, then `npm run verify:full`. With an existing production build, run `npm run test:e2e`. To use installed Chrome on macOS run `USE_CHROME=1 npm run test:e2e`.

Import test and expect from `../fixtures/test` in tests/e2e. The fixture monitors the default page during each test. It subscribes to console, page errors, crashes, request and response metadata, failures and request timings. Chromium adds CDP Log entries and before/after Performance metrics. Additional tabs are outside this fixture. The diagnostics supplement existing assertions. They do not independently fail a test for logged messages.

Look under playwright-history/<UTC timestamp>-<UUID>/summary.json. Each test attempt has its own numbered folder. Open its diagnostics JSON or screenshot, or use `npx playwright show-trace <path-to-trace.zip>`. Attachments depend on how far the test got. Browser startup failures can leave only an error summary and trace. The reporter retains the three newest completed invocations by start time, including failures. Retries are grouped within each invocation. Force-killed runs can leave incomplete folders. Do not override the configured reporter. History lives on the local machine, not across fresh CI runners.

Keep these artifacts private. Structured URL fields omit query strings and credentials. Raw traces, console messages, errors and screenshots may still contain secrets. Use synthetic accounts. The files are ignored by Git.
