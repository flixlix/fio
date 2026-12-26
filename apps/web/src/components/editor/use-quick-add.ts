import * as React from "react"

type QuickAddResult = { keep: string; error: string }

function isQuickAddResult(value: unknown): value is QuickAddResult {
  return (
    typeof value === "object" &&
    value !== null &&
    "keep" in value &&
    "error" in value
  )
}

export function useQuickAdd(onSubmit: (text: string) => unknown) {
  const [text, setText] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const errorId = React.useId()

  const submit = () => {
    if (!text.trim()) return
    const result = onSubmit(text)
    if (isQuickAddResult(result)) {
      setText(result.keep)
      setError(result.error)
      return
    }
    setError(null)
    if (result !== false) setText("")
  }

  const invalid =
    error === null ? {} : { "aria-invalid": true, "aria-describedby": errorId }

  const inputProps = {
    value: text,
    enterKeyHint: "done" as const,
    autoComplete: "off",
    ...invalid,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      setText(event.target.value)
      setError(null)
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault()
        submit()
      }
    },
  }

  return { inputProps, submit, error, errorId, filled: text.trim() !== "" }
}
