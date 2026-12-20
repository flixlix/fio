import { RiCloseLine, RiSearchLine } from "@remixicon/react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { useEffect, useRef } from "react"

export function FindSearchField({
  query,
  onQuery,
  label,
  placeholder,
  focusKey,
}: {
  query: string
  onQuery: (value: string) => void
  label: string
  placeholder: string
  focusKey: string
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (focusKey !== "") input.current?.focus({ preventScroll: true })
  }, [focusKey])
  return (
    <search className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 bg-background px-4 py-2 lg:top-16 lg:mx-0 lg:px-0">
      <InputGroup className="h-14 rounded-2xl bg-muted">
        <InputGroupAddon>
          <RiSearchLine className="size-5" />
        </InputGroupAddon>
        <InputGroupInput
          ref={input}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={label}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            onQuery(event.target.value)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
          }}
          className="text-base [&::-webkit-search-cancel-button]:hidden"
        />
        {query !== "" && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-sm"
              className="size-11"
              aria-label="Clear search"
              onClick={() => {
                onQuery("")
              }}
            >
              <RiCloseLine />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </search>
  )
}
