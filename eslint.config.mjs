import commentRule from "./tooling/comment-rule.mjs";
import next from "eslint-config-next/core-web-vitals";
import ts from "typescript-eslint";

const typed = ["src/**/*.{ts,tsx}", "tests/**/*.ts", "*.config.ts"];
const featureInternals = {
  group: ["@/features/*/**", "**/features/*/**"],
  message: "Import the feature public index instead of its internals.",
};
const databaseZone = {
  target: "./src",
  from: "./src/infrastructure/database",
  message: "Use a server repository instead of accessing SQLite directly.",
};
const config = [
  {
    ignores: [
      ".next/**",
      "coverage/**",
      "test-results/**",
      "playwright-history/**",
      "playwright-report/**",
      "next-env.d.ts",
    ],
  },
  ...next,
  {
    plugins: { starter: { rules: { "no-unjustified-comments": commentRule } } },
    rules: { "starter/no-unjustified-comments": "error" },
  },
  ...ts.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: typed,
  })),
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
  },
  {
    files: typed,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": true, "ts-ignore": true, "ts-nocheck": true },
      ],
      "@typescript-eslint/no-non-null-assertion": "error",
      "no-empty": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "import/no-cycle": "error",
      "no-restricted-imports": ["error", { patterns: [featureInternals] }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/infrastructure/database/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "node:sqlite",
              message: "Open SQLite only inside src/infrastructure/database.",
            },
          ],
          patterns: [featureInternals],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/infrastructure/database/**",
      "src/server/repositories/**",
      "src/app/api/**",
    ],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            databaseZone,
            {
              target: ["./src/app", "./src/features"],
              from: "./src/server/repositories",
              message: "Client code should use /api/plans.",
            },
            {
              target: "./src/shared",
              from: ["./src/app", "./src/features", "./src/server"],
              message:
                "Shared code must be independent. Pass data in as arguments.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/app/api/**/*.{ts,tsx}"],
    rules: {
      "import/no-restricted-paths": ["error", { zones: [databaseZone] }],
    },
  },
  {
    files: ["tests/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[property.name=/^(skip|only|todo|fixme)$/]",
          message: "Run the complete suite. Remove focused or skipped tests.",
        },
      ],
    },
  },
  {
    files: ["tests/e2e/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@playwright/test",
              importNames: ["test"],
              message:
                "Use tests/fixtures/test to capture browser diagnostics.",
            },
          ],
        },
      ],
    },
  },
];
export default config;
