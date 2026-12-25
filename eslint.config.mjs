import next from "eslint-config-next/core-web-vitals";
import ts from "typescript-eslint";

const typed = ["src/**/*.{ts,tsx}", "tests/**/*.ts", "*.config.ts"];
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
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*/**", "**/features/*/**"],
              message:
                "Import the feature public index instead of its internals.",
            },
            {
              group: [
                // Fix later, add in some SQLite functionalities and add the group in here
                "@/infrastructure/database",
                "@/infrastructure/database/**",
                "**/infrastructure/database/**",
              ],
              message: "Access data through a server repository.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/repositories/**/*.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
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
