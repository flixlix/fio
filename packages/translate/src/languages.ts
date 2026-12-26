export const languages = {
  cs: "Czech",
  da: "Danish",
  de: "German",
  en: "English",
  es: "Spanish",
  fi: "Finnish",
  fr: "French",
  hu: "Hungarian",
  it: "Italian",
  nb: "Norwegian Bokmål",
  nl: "Dutch",
  pl: "Polish",
  pt: "Portuguese",
  ro: "Romanian",
  sk: "Slovak",
  sl: "Slovenian",
  sv: "Swedish",
  tr: "Turkish",
  uk: "Ukrainian",
} as const

export type Language = keyof typeof languages

export const languageCodes = Object.keys(languages).filter(
  (code): code is Language => code in languages
)

export function preferredLanguages(tags: readonly string[]): Language[] {
  const found = tags.map((tag) => {
    const [code = ""] = tag.toLowerCase().split(/[-_]/u)
    return code === "no" ? "nb" : code
  })
  return [...new Set(found)].filter((code): code is Language =>
    Object.hasOwn(languages, code)
  )
}
