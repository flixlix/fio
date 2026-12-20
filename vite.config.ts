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
    plugins: ["typescript", "unicorn", "oxc", "react", "jsx-a11y", "import"],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "fio", specifier: "./tooling/lint/src/plugin.ts" },
    ],
    rules: {
      "fio/no-comments": "error",
      "vite-plus/prefer-vite-plus-imports": "error",
      "typescript/consistent-type-imports": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/no-unsafe-type-assertion": "error",
      "typescript/no-unnecessary-type-assertion": "error",
      "typescript/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description" },
      ],
      "typescript/no-floating-promises": "error",
      "typescript/no-misused-promises": "error",
      "typescript/await-thenable": "error",
      "no-console": "error",
      "no-debugger": "error",
      "no-restricted-imports": ["error", { patterns: sharedBoundaries }],
      "react/rules-of-hooks": "error",
      "react/exhaustive-deps": "error",
      "react/jsx-key": "error",
      "react/set-state-in-effect": "error",
      "react/refs": "error",
      "jsx-a11y/no-autofocus": "warn",
      "jsx-a11y/prefer-tag-over-role": "warn",
      "jsx-a11y/label-has-associated-control": "warn",
      "jsx-a11y/control-has-associated-label": "warn",
      "jsx-a11y/click-events-have-key-events": "warn",
      "jsx-a11y/no-static-element-interactions": "warn",
      "jsx-a11y/no-noninteractive-element-interactions": "warn",
    },
    overrides: [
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
    ],
  },
})
