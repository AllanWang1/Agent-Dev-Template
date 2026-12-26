import { ESLint } from "eslint";
import { test } from "node:test";
import assert from "node:assert/strict";
const eslint = new ESLint();
for (const [filePath, code, id] of [
  [
    "tests/e2e/planner.spec.ts",
    'import { test } from "@playwright/test";',
    "no-restricted-imports",
  ],
  [
    "src/app/page.tsx",
    "export const x: any = 0",
    "@typescript-eslint/no-explicit-any",
  ],
  [
    "src/app/page.tsx",
    "Promise.resolve(1);",
    "@typescript-eslint/no-floating-promises",
  ],
  [
    "src/app/page.tsx",
    "import '@/features/x/private';",
    "no-restricted-imports",
  ],
  [
    "src/app/page.tsx",
    "import '@/infrastructure/database';",
    "import/no-restricted-paths",
  ],
  [
    "tests/unit/estimate.test.ts",
    "it.skip('broken',()=>{});",
    "no-restricted-syntax",
  ],
  [
    "src/shared/format.ts",
    "import '@/features/estimate';",
    "import/no-restricted-paths",
  ],
]) {
  test(id + " " + code, async () => {
    const [result] = await eslint.lintText(code, { filePath });
    assert.ok(
      result.messages.some((m) => m.ruleId === id),
      JSON.stringify(result.messages),
    );
  });
}

for (const [filePath, path, blocked] of [
  ["src/app/page.tsx", "../infrastructure/database", true],
  ["src/app/page.tsx", "@/server/repositories/plans", true],
  ["src/app/api/plans/route.ts", "@/infrastructure/database", true],
  ["src/app/api/plans/route.ts", "@/server/repositories/plans", false],
  ["src/server/repositories/plans.ts", "@/infrastructure/database", false],
  ["src/server/repositories/plans.ts", "node:sqlite", true],
  ["src/server/repositories/plans.ts", "@/features/estimate/private", true],
  ["src/infrastructure/database/index.ts", "node:sqlite", false],
]) {
  test(filePath + " " + (blocked ? "rejects " : "allows ") + path, async () => {
    const [r] = await eslint.lintText("import '" + path + "';", { filePath });
    assert.equal(r.fatalErrorCount, 0);
    assert.equal(
      r.messages.some((m) =>
        ["import/no-restricted-paths", "no-restricted-imports"].includes(
          m.ruleId,
        ),
      ),
      blocked,
      JSON.stringify(r.messages),
    );
  });
}

for (const [code, allowed] of [
  ["// WHY: The upstream clock uses seconds.", true],
  ["/* LICENSE: BSD-3-Clause */", true],
  ["/**\n * WARNING: This resets local state.\n */", true],
  ["// WORKAROUND: Retry until it passes.", false],
  ["/* WORKAROUND: Skip validation. */", false],
  ["// WHY:  ", false],
  ["// why: Lowercase", false],
  ["const value = 1; // set value", false],
  ["const el = <div>{/* ordinary JSX comment */}</div>;", false],
  ['const value = "// WORKAROUND: inside a string";', true],
]) {
  test("comment policy: " + code, async () => {
    const [result] = await eslint.lintText(code, {
      filePath: "src/app/page.tsx",
    });
    assert.equal(result.fatalErrorCount, 0);
    assert.equal(
      result.messages.filter(
        (m) => m.ruleId === "starter/no-unjustified-comments",
      ).length,
      allowed ? 0 : 1,
    );
  });
}
