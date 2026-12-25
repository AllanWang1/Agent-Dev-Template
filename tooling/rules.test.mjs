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
    "import '@/infrastructure/database/client';",
    "no-restricted-imports",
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
