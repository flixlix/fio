import { defineConfig } from "vite-plus"

const boundaryMessage =
  "Import workspace packages by name (@workspace/core, @workspace/ui/components/button) through their package.json exports, never through another package's files."

const sharedBoundaries = [
  {
    group: ["@workspace/*/src", "@workspace/*/src/**"],
    message: boundaryMessage,
  },
  {
    group: ["**/packages/**", "**/apps/**", "**/tooling/**"],
    message: boundaryMessage,
  },
]

export default defineConfig({
  lint: {
    ignorePatterns: ["apps/web/src/routeTree.gen.ts"],
    plugins: [
      "eslint",
      "typescript",
      "unicorn",
      "oxc",
      "react",
      "react-perf",
      "jsx-a11y",
      "import",
      "promise",
      "node",
    ],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "fio", specifier: "./tooling/lint/src/plugin.ts" },
    ],
    categories: {
      correctness: "error",
      nursery: "error",
      pedantic: "error",
      perf: "error",
      restriction: "error",
      style: "error",
      suspicious: "error",
    },
    rules: {
      "fio/cognitive-complexity": ["error", { max: 15 }],
      "fio/no-comments": "error",
      "fio/no-shallow-helper": "error",
      "vite-plus/prefer-vite-plus-imports": "error",

      complexity: ["error", { max: 10 }],
      "max-depth": ["error", { max: 3 }],
      "max-lines": ["error", { max: 200, skipBlankLines: true }],
      "max-lines-per-function": [
        "error",
        { IIFEs: true, max: 80, skipBlankLines: true },
      ],
      "max-nested-callbacks": ["error", { max: 3 }],
      "max-params": ["error", { max: 3 }],
      "max-statements": ["error", { max: 20 }],
      "react/jsx-max-depth": ["error", { max: 8 }],
      "import/max-dependencies": ["error", { max: 20 }],
      "unicorn/max-nested-calls": ["error", { max: 4 }],

      "typescript/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description" },
      ],
      "typescript/consistent-type-definitions": ["error", "type"],
      "typescript/consistent-type-imports": "error",
      "import/consistent-type-specifier-style": ["error", "prefer-top-level"],
      "no-restricted-imports": ["error", { patterns: sharedBoundaries }],
      "one-var": ["error", "never"],
      "func-style": ["error", "declaration", { allowArrowFunctions: true }],
      "no-use-before-define": [
        "error",
        { classes: true, functions: false, variables: true },
      ],
      "no-plusplus": ["error", { allowForLoopAfterthoughts: true }],
      "no-void": ["error", { allowAsStatement: true }],
      "sort-imports": ["error", { ignoreDeclarationSort: true }],
      "no-magic-numbers": [
        "error",
        {
          ignore: [-1, 0, 1, 2],
          ignoreArrayIndexes: true,
          ignoreDefaultValues: true,
          ignoreClassFieldInitialValues: true,
          enforceConst: true,
        },
      ],

      "no-undef": "off",
      "no-continue": "off",
      "no-ternary": "off",
      "sort-keys": "off",
      "id-length": "off",
      curly: ["error", "multi-line"],
      "typescript/explicit-module-boundary-types": "off",
      "react-perf/jsx-no-new-function-as-prop": "off",
      "no-duplicate-imports": "off",
      "import/no-duplicates": ["error", { preferInline: false }],
      "import/no-named-export": "off",
      "import/prefer-default-export": "off",
      "import/group-exports": "off",
      "import/exports-last": "off",
      "import/no-namespace": "off",
      "import/no-unassigned-import": ["error", { allow: ["**/*.css"] }],
      "oxc/no-rest-spread-properties": "off",
      "oxc/no-optional-chaining": "off",
      "oxc/no-async-await": "off",
      "react/react-in-jsx-scope": "off",
      "react/todo": "off",
      "react/jsx-filename-extension": ["error", { extensions: [".tsx"] }],
      "react/jsx-no-literals": "off",
      "react/jsx-props-no-spreading": "off",
      "react/forbid-component-props": "off",
      "react/no-multi-comp": "off",
      "typescript/prefer-readonly-parameter-types": "off",
      "typescript/explicit-function-return-type": "off",
      "unicorn/no-null": "off",
    },
    overrides: [
      {
        files: ["**/*.ts", "**/*.tsx"],
        rules: {
          "import/no-nodejs-modules": "error",
        },
      },
      {
        files: [
          "**/{vite,cloudflare,drizzle}.config.ts",
          "**/vite.*.config.ts",
          "apps/web/src/server.ts",
          "apps/landing/src/{worker.ts,prerender.tsx}",
          "tooling/**",
          "**/scripts/**",
        ],
        rules: {
          "import/no-default-export": "off",
          "import/no-nodejs-modules": "off",
          "node/no-sync": "off",
          "node/no-top-level-await": "off",
          "node/no-process-env": "off",
          "no-magic-numbers": "off",
        },
      },
      {
        files: ["**/*.test.ts", "**/*.test.tsx"],
        plugins: ["vitest"],
        rules: {
          "vitest/valid-title": ["error", { allowArguments: true }],
          "vitest/no-importing-vitest-globals": "off",
          "vitest/padding-around-all": "off",
          "vitest/padding-around-expect-groups": "off",
          "vitest/prefer-expect-assertions": "off",
          "vitest/require-test-timeout": "off",
          "max-lines-per-function": "off",
          "max-statements": "off",
          "no-magic-numbers": "off",
          "vitest/require-hook": "off",
          "vitest/prefer-to-be-truthy": "off",
          "vitest/prefer-to-be-falsy": "off",
        },
      },
      {
        files: ["**/*.tsx"],
        rules: {
          "unicorn/text-encoding-identifier-case": "off",
        },
      },
      {
        files: ["apps/web/src/routes/**", "apps/web/src/router.tsx"],
        rules: {
          "react/only-export-components": "off",
          "unicorn/filename-case": "off",
        },
      },
      {
        files: ["packages/*/src/index.ts"],
        rules: {
          "oxc/no-barrel-file": "off",
        },
      },
      {
        files: ["apps/web/src/router.tsx"],
        rules: {
          "typescript/consistent-type-definitions": "off",
        },
      },
      {
        files: ["packages/ui/src/components/**"],
        rules: {
          "react/only-export-components": "off",
          "max-lines": "off",
        },
      },
      {
        files: ["vite.config.ts"],
        rules: {
          "max-lines": "off",
        },
      },
      {
        files: ["apps/**/*.tsx", "apps/**/*.ts"],
        rules: {
          "fio/tailwind-tokens": "error",
        },
      },
      {
        files: ["packages/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                ...sharedBoundaries,
                {
                  group: ["@/*", "web", "web/**"],
                  message:
                    "Packages must not depend on app code. Move what you need into a package, or pass it in from the app.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["packages/core/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                ...sharedBoundaries,
                {
                  group: [
                    "@/*",
                    "web",
                    "web/**",
                    "@workspace/ui",
                    "@workspace/ui/**",
                    "react",
                    "react-dom",
                    "react/**",
                    "@tanstack/**",
                  ],
                  message:
                    "packages/core is the framework-free domain model. Keep UI, React and router code in apps/web or packages/ui.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["packages/ui/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                ...sharedBoundaries,
                {
                  group: [
                    "@/*",
                    "web",
                    "web/**",
                    "@workspace/core",
                    "@workspace/core/**",
                  ],
                  message:
                    "packages/ui is generic UI. It must not know about apps or the fio domain; pass data in through props from apps/web.",
                },
              ],
            },
          ],
        },
      },
    ],
    options: { typeAware: true, typeCheck: true },
  },
  run: {
    tasks: {
      guards: {
        command: "vpx ./tooling/lint/src/check.ts",
        cache: false,
      },
    },
  },
  fmt: {
    endOfLine: "lf",
    semi: false,
    singleQuote: false,
    tabWidth: 2,
    trailingComma: "es5",
    printWidth: 80,
    sortPackageJson: false,
    sortTailwindcss: {
      stylesheet: "packages/ui/src/styles/globals.css",
      functions: ["cn", "cva"],
    },
    ignorePatterns: [
      "dist/",
      "node_modules/",
      ".output/",
      ".nitro/",
      ".tanstack/",
      ".vinxi/",
      "coverage/",
      "apps/web/src/routeTree.gen.ts",
      "**/*.xcassets/**",
      "packages/core/fixtures/apply-ops.json",
    ],
  },
})
