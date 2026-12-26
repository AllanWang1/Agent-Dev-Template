# Working in this starter

Use Node 24. See [README.md](README.md) for setup. Before editing, identify the observable behavior that should change and what must stay the same. Clarify any ambiguity that would change the public contract.

Prefer self-documenting code. Use comments very sparingly, only for legal notices (`LICENSE:`), non-obvious reasoning (`WHY:`) or hazards (`WARNING:`). Address root causes. Workarounds and comments explaining workarounds are discouraged.

## Where changes belong

- **UI** lives in `src/app/`. Preview calculations locally and use the HTTP API for persistence. In the planner, typing previews a result and only **Save plan** writes a row.
- **Business rules** live in `src/features/<name>/`. Export the public API from `index.ts`. Keep `src/shared/` independent of app, feature and server modules.
- **HTTP handlers** live in `src/app/api/**/route.ts`. Validate requests, recompute derived values on the server and delegate database operations to repositories.
- **SQL queries** belong in `src/server/repositories/`. Bind parameters. Keep SQLite driver imports, connection setup and schema initialization in `src/infrastructure/database/`. See [SQLITE.md](SQLITE.md).

## When work is split between agents

A single agent can implement and test a change. If separate roles are assigned, agree on inputs, outputs, errors and acceptance examples before working independently.

| Role | Editing scope | Responsibility |
| --- | --- | --- |
| Implementation | `src/` | Implement the agreed behavior. Report any contract conflict. |
| Testing | `tests/unit/`, `tests/integration/`, `tests/e2e/` | Derive black-box tests from the requirements before reading the new implementation. Check uncovered branches afterward. |
| Review | Read-only | Compare the diff and verification evidence with the original request. |

These are working agreements. The template does not enforce per-agent filesystem permissions. Assign changes to shared fixtures, tooling, configuration or CI explicitly. If a test and implementation disagree, resolve the expected behavior against the requirement before changing either. The coordinating agent runs final verification after integrating changes.

## Tests and verification

- For bugs, reproduce the failure first. For features, cover a successful case and a boundary or invalid input.
- Put pure logic tests in `tests/unit/` and route tests in `tests/integration/`. Follow `plans.test.ts` to isolate SQLite with a temporary `PLANNER_DATA_DIR`. Never use development data for tests.
- Put browser workflows in `tests/e2e/*.spec.ts`. Import `test` and `expect` from `../fixtures/test`. The fixture records diagnostics. Add assertions for conditions that should fail the test.
- Pair lint rule changes with allowed and rejected examples in `tooling/rules.test.mjs`. Test reporter changes in `tooling/history.test.mjs` and MCP changes in `tooling/browser/`.
- Run focused tests while editing. Run `npm run verify:full` before handing off code changes. For documentation-only changes, check references and commands. Never weaken assertions, coverage, lint, types or CI to make a check pass.
- Report what changed, what passed, and any failed or unavailable checks. For browser failures, inspect `playwright-history/<run>/summary.json` and the associated artifacts. See [DIAGNOSTICS.md](DIAGNOSTICS.md).

## Interactive UI checks

Use synthetic data and the actual local server URL. Exercise the changed workflow and inspect desktop and mobile layouts.

- **browser-actions** uses one tab. Each action returns a UI snapshot and diagnostics. Check `console.issues`, `network.issues`, `network.pending` and `unavailable` even when `ok` is true. Use `observe` for delayed results.
- **chrome-devtools** uses a separate session. Reproduce the workflow there for screenshots or performance traces. Keep the same page ID during measurement and stop any trace you start. See [CHROME-DEVTOOLS.md](CHROME-DEVTOOLS.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
