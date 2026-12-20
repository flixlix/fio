import { describe, it } from "vite-plus/test"
import { RuleTester } from "vite-plus/lint/plugins-dev"

RuleTester.describe = (name, run): void => {
  describe(name, run)
}
RuleTester.it = (name, run): void => {
  it(name, run)
}

export const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
})
