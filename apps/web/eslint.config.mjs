import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

/**
 * Flat config, natively (no FlatCompat): eslint-config-next 16 exports flat
 * arrays. Rules below are the two promises this codebase makes — no `any`, and
 * UI never imports a repository — plus the usual Next.js checks.
 *
 * @type {import("eslint").Linter.Config[]}
 */
const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [".next/**", "public/sw.js", "playwright-report/**", "test-results/**"],
  },
  {
    rules: {
      // The brief allows no `any`. These two rules are the guard rail.
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": ["warn", { prefer: "type-imports" }],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      // UI must never reach past the hook layer into data/ directly.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/data/*"],
              message:
                "Components call feature hooks (features/<domain>/queries), not repositories. See AGENTS.md.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/**/*.ts", "src/features/**/*.tsx", "src/app/**/*.tsx", "src/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/data/*"],
              message: "Only features/**/queries.ts may import repositories. See AGENTS.md.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/features/**/queries.ts",
      "src/features/**/*.server.ts",
      "src/features/**/__tests__/*.ts",
      "src/features/design/fixtures.ts",
    ],
    rules: { "no-restricted-imports": "off" },
  },
];

export default config;
