import { describe, it } from "vite-plus/test"
import { RuleTester } from "vite-plus/lint/plugins-dev"

RuleTester.describe = describe
RuleTester.it = it

export const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
})
