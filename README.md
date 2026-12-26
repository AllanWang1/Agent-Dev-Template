# Web Terminator Starter

A Next.js 16 and TypeScript starter for developers working with coding agents. ESLint checks module boundaries, Vitest checks application logic, and Playwright records browser diagnostics during desktop and mobile tests.

The included **sample Focus Planner** demonstrates one complete feature. Enter **51** minutes, check that the preview shows **3 blocks**, select **Save plan**. The saved plan should appear under **Recent plans**.

## Run locally

Use Node.js 24 (see [.nvmrc](.nvmrc)) and npm. From the repository root, run the following. If you use nvm, run `nvm use` first.

```sh
npm ci
npx playwright install chromium
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the address printed by Next.js. SQLite creates `.data/planner.sqlite` on first access. No database service or API key is required. On Linux, use `npx playwright install --with-deps chromium` if browser libraries are missing.

Before changing the starter, run `npm run verify:full` to establish a baseline. This builds the application and starts its own test server on port 3187.

## Build your own application

Start from a clean checkout or a copy of the Git-tracked files. Leave generated directories such as `node_modules`, `.next`, `.data` and `playwright-history` behind. Run `npm ci` in the new project so npm recreates executable links for your machine.

1. Rename the package in [package.json](package.json) and run `npm install --package-lock-only`. Update the page metadata in [layout.tsx](src/app/layout.tsx) and replace the sample branding in [page.tsx](src/app/page.tsx).
2. Pick one observable behavior and write its first test. For example, a plan of exactly 25 minutes needs one block, while 26 minutes needs two.
3. Implement the calculation in `src/features/<feature>/`. Export the public functions and types from `index.ts`. Put utilities that work across features in `src/shared/`.
4. For persistent data, add repository functions, a route handler and a UI that calls the route. Validate external input on the server even when the UI already validates it.
5. Replace the planner's UI, routes, tests and schema together as your own feature takes over. Update [AGENTS.md](AGENTS.md) with project-specific expectations. Keep the verification scripts and diagnostic fixture.

### Follow one saved plan through the code

| Layer | Example | Responsibility |
| --- | --- | --- |
| Preview | [page.tsx](src/app/page.tsx) | Calculate locally while the user types. |
| Business rule | [estimate](src/features/estimate/index.ts) | Validate whole minutes from 1 to 480 and round up to 25-minute blocks. |
| Client | [History.tsx](src/app/History.tsx) | Load recent plans and send a POST only when the user saves. |
| HTTP API | [plans route](src/app/api/plans/route.ts) | Recalculate blocks from submitted minutes, return 201 on save and 400 for invalid input. GET returns the latest five rows. |
| Repository | [plans.ts](src/server/repositories/plans.ts) | Execute parameterized queries. |
| Infrastructure | [database](src/infrastructure/database/index.ts) | Open SQLite, initialize the schema and close the connection. |

The separate [estimate endpoint](src/app/api/estimate/route.ts) lets other clients request a calculation. `GET /api/estimate?minutes=51` returns `{"blocks":3}` without saving. The preview uses the same function directly.

**Deployment limits.** This demo shares one history across visitors and has no authentication. Use synthetic data. SQLite requires a Node runtime with writable, persistent storage. Set `PLANNER_DATA_DIR` to change the storage directory. See [SQLite notes](SQLITE.md) before adapting the storage layer.

## Add tests with each change

For a bug, reproduce it with a failing test first. For a new feature, define the successful outcome and invalid/boundary cases. Run the focused test during development and the full suite before opening a pull request.

| What changed | Where to add coverage | What to verify |
| --- | --- | --- |
| Business logic | [tests/unit](tests/unit/estimate.test.ts) | Boundary values, invalid inputs and expected results. |
| API or SQL | [tests/integration](tests/integration/plans.test.ts) | Status codes, response shape, persisted values and rejected writes. |
| User workflow | [tests/e2e](tests/e2e/planner.spec.ts) | Visible behavior, errors, reloads, mobile layout and accessibility. |
| Import rules | [tooling/rules.test.mjs](tooling/rules.test.mjs) | One allowed import and one violation with the expected rule ID. |
| Reporting or agent tools | [history tests](tooling/history.test.mjs) and [browser tests](tooling/browser/actions.test.mjs) | Retention, failures and the information returned after an action. |

### Unit and integration tests

Vitest discovers `tests/**/*.test.ts`. For example, add this boundary case to a new file under `tests/unit/`.

```ts
import { expect, it } from "vitest";
import { estimate } from "@/features/estimate";

it("starts a fourth block after 75 minutes", () => {
  expect(estimate(60)).toBe(3);
  expect(estimate(75)).toBe(3);
  expect(estimate(76)).toBe(4);
});
```

Run a single file with `npx vitest run tests/unit/estimate.test.ts`. For database tests, follow the existing temporary-directory setup. Stub `PLANNER_DATA_DIR` before the first query, restore the environment and remove the directory after each test. These tests call route handlers directly against real SQLite. Use Playwright to test the HTTP round trip.

[Vitest coverage](vitest.config.ts) requires 90% for each of lines, branches, functions and statements across the included TypeScript logic and route handlers. TSX components are outside this coverage calculation.

### Browser tests

Create a file such as `tests/e2e/boundary.spec.ts`. Import the extended fixture so every test receives console, network and Chromium performance diagnostics.

```ts
import { test, expect } from "../fixtures/test";

test("adding one minute starts another block", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("Task length in minutes");
  await input.fill("25");
  await expect(page.getByRole("status")).toHaveText("1 block");
  await input.fill("26");
  await expect(page.getByRole("status")).toHaveText("2 blocks");
});
```

Rebuild after application changes. Playwright starts the **production build** on port 3187 and uses `.data/e2e` for its database. Avoid assuming this database is empty or relying on test order.

```sh
npm run build
npx playwright test tests/e2e/planner.spec.ts --project=desktop --headed
```

## Verification commands

| Command | Checks |
| --- | --- |
| `npm run typecheck` | Next.js route types and TypeScript |
| `npm run lint` | ESLint with zero warnings allowed |
| `npm run test:rules` | Lint fixtures, history retention and browser-action contracts |
| `npm test` | Vitest unit and integration tests with coverage |
| `npm run test:e2e` | Desktop and mobile Chromium tests against an existing build |
| `npm run test:actions` | Real browser smoke test for the custom MCP server |
| `npm run verify` | Type checking, lint, tooling tests, Vitest and production build |
| `npm run verify:full` | All of the above, including both browser suites |

[GitHub Actions](.github/workflows/verify.yml) runs `verify:full` on pushes and pull requests. If you add a new Node tooling test file, include it in the appropriate npm script so CI runs it.

## Architectural rules

[ESLint](eslint.config.mjs) rejects direct SQLite driver imports outside database infrastructure, direct database imports from API routes and repository imports from UI code. Import features through their public entry points. Shared utilities must stay independent of application, feature and server modules.

For example, a route can import `@/server/repositories/plans`. Importing `@/infrastructure/database` from that route violates the boundary. To change a boundary, update the rule, its remediation message and its positive and negative tests together. Avoid suppressions and skipped tests.

## Browser diagnostics and coding agents

Start with `playwright-history/<run>/summary.json` after an E2E run. The [reporter](tooling/history.mjs) retains the three newest completed runs, including failures. Each attempt links to available JSON diagnostics, screenshots and traces. Open a trace with `npx playwright show-trace <path-to-trace.zip>`. Keep artifacts private because they can contain page content and request data. See [Diagnostics](DIAGNOSTICS.md).

Interactive exploration is optional. Open the repository as a trusted Codex project to load [.codex/config.toml](.codex/config.toml). The client starts both servers over stdio.

- **browser-actions** returns UI, console, network and performance observations after each action. Inspect reported issues even if the action succeeded.
- **chrome-devtools** uses installed Chrome for screenshots and detailed profiling. It has its own browser session, so reproduce the workflow there before tracing.

Interactive actions are separate from the three-run Playwright archive. See [Chrome DevTools setup](CHROME-DEVTOOLS.md) for examples and [AGENTS.md](AGENTS.md) for the development workflow.
