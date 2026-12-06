import query from "@tanstack/eslint-plugin-query"
import router from "@tanstack/eslint-plugin-router"
import boundaries from "eslint-plugin-boundaries"
import react from "eslint-plugin-react"
import reactHooks from "eslint-plugin-react-hooks"
import tseslint from "typescript-eslint"

const sharedImportPatterns = [
  {
    group: ["@/components/**", "@/lib/**", "@/hooks/**", "@/utils/**"],
    message: "Import shared code from @/shared.",
  },
  {
    regex: String.raw`^(\.\./)+shared(/|$)`,
    message: "Import shared code from @/shared.",
  },
]

const routeImportPatterns = [
  ...sharedImportPatterns,
  {
    regex: String.raw`^@/domains/[^/]+/features/[^/]+/.+`,
    message: "Route files stay thin and only import a feature's public entry.",
  },
  {
    regex: String.raw`^@/domains/[^/]+/(model|actions)(/|$)`,
    message: "Route files stay thin and only import a feature's public entry.",
  },
  {
    regex: String.raw`^@/shared(/|$)`,
    message: "Route files stay thin and only import a feature's public entry.",
  },
  {
    regex: String.raw`^(\.\./)+domains/[^/]+/features/[^/]+/.+`,
    message: "Route files stay thin and only import a feature's public entry.",
  },
]

const featureImportPatterns = [
  ...sharedImportPatterns,
  {
    regex: String.raw`^@/domains/[^/]+/features/`,
    message: "Features do not import each other's internals. Use a relative import inside the same feature.",
  },
  {
    regex: String.raw`^\.\./(?!\.\./(model|actions)(/|$))`,
    message: "Features do not import each other's internals.",
  },
]

const element = (type, pattern, capture) => ({
  type,
  pattern,
  partialMatch: false,
  ...(capture ? { capture } : {}),
})

const allow = (from, types) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types } } },
})

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "src/routeTree.gen.ts"] },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      react,
      "react-hooks": reactHooks,
      boundaries,
      "@tanstack/query": query,
      "@tanstack/router": router,
    },
    settings: {
      react: { version: "19" },
      "import/resolver": {
        typescript: { project: "./tsconfig.json" },
      },
      "boundaries/elements": [
        element("feature", "src/domains/*/features/*", ["domain", "feature"]),
        element("domain-actions", "src/domains/*/actions", ["domain"]),
        element("domain-model", "src/domains/*/model", ["domain"]),
        element("app-route", "src/app/routes"),
        element("app-provider", "src/app/providers"),
        element("app-layout", "src/app/layouts"),
        element("shared", "src/shared"),
      ],
      "boundaries/files": [{ pattern: "src/router.tsx", category: "entry" }],
    },
    rules: {
      "react/no-multi-comp": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/immutability": "error",
      "react-hooks/purity": "error",
      "react-hooks/static-components": "error",
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/set-state-in-render": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            allow("shared", ["shared"]),
            {
              from: { element: { type: "domain-model" } },
              allow: {
                to: {
                  element: {
                    type: "domain-model",
                    captured: { domain: "{{ from.element.captured.domain }}" },
                  },
                },
              },
            },
            allow("domain-actions", ["domain-model", "domain-actions"]),
            allow("feature", ["shared", "domain-model", "domain-actions", "app-provider"]),
            allow("app-provider", ["shared", "domain-model", "domain-actions", "app-provider"]),
            allow("app-layout", ["shared", "app-provider", "app-layout", "domain-model"]),
            allow("app-route", ["feature", "app-layout", "app-provider", "app-route"]),
            {
              from: { file: { categories: "entry" } },
              allow: { to: { element: { types: ["app-provider", "app-route"] } } },
            },
          ],
        },
      ],
      "no-restricted-imports": ["error", { patterns: sharedImportPatterns }],
      complexity: ["error", 20],
      "@tanstack/query/exhaustive-deps": "error",
      "@tanstack/query/stable-query-client": "error",
      "@tanstack/query/no-unstable-deps": "error",
      "@tanstack/router/create-route-property-order": "error",
    },
  },
  {
    files: ["src/app/routes/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: routeImportPatterns }],
    },
  },
  {
    files: ["src/domains/**/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: featureImportPatterns }],
    },
  },
  {
    files: ["src/shared/ui/**/*.{ts,tsx}"],
    rules: {
      // shadcn compound primitives ship several components in one file.
      "react/no-multi-comp": "off",
      complexity: "off",
    },
  },
)
