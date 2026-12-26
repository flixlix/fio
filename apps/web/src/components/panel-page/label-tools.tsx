import { RiArrowDownSLine, RiArrowGoBackLine } from "@remixicon/react"
import { useNavigate } from "@tanstack/react-router"
import { languages, preferredLanguages } from "@workspace/translate/languages"
import type { Language } from "@workspace/translate/languages"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Spinner } from "@workspace/ui/components/spinner"
import { useMemo } from "react"

import type { LabelDraft } from "@/lib/label-draft"

function byPreference(): Language[] {
  const preferred = preferredLanguages(globalThis.navigator.languages)
  const all = preferredLanguages(Object.keys(languages))
  const others = all
    .filter((code) => !preferred.includes(code))
    .toSorted((a, b) => languages[a].localeCompare(languages[b]))
  return [...preferred, ...others]
}

function TranslateMenu({ draft }: { draft: LabelDraft }) {
  const codes = useMemo(() => byPreference(), [])
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={(props) => (
          <Button
            variant="outline"
            disabled={!draft.canTranslate || draft.translating}
            {...props}
          >
            {draft.translating ? "Translating…" : "Translate"}
            {draft.translating ? (
              <Spinner data-icon="inline-end" />
            ) : (
              <RiArrowDownSLine data-icon="inline-end" />
            )}
          </Button>
        )}
      />
      <DropdownMenuContent align="start" className="max-h-72 w-48">
        <DropdownMenuGroup>
          {codes.map((code) => (
            <DropdownMenuItem
              key={code}
              onSelect={() => {
                void draft.translate(code)
              }}
            >
              {languages[code]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SignInToTranslate({ draft }: { draft: LabelDraft }) {
  const navigate = useNavigate()
  return (
    <Button
      variant="outline"
      onClick={() => {
        if (draft.isChanged && !draft.save()) return
        void navigate({ to: "/sign-in" })
      }}
    >
      {draft.isChanged ? "Save and sign in" : "Sign in to translate"}
    </Button>
  )
}

export function LabelTools({ draft }: { draft: LabelDraft }) {
  const { undo } = draft
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          disabled={draft.translating}
          onClick={draft.handleCapitalize}
        >
          Capitalize
        </Button>
        {draft.signedIn ? (
          <TranslateMenu draft={draft} />
        ) : (
          <SignInToTranslate draft={draft} />
        )}
        {undo !== null && (
          <Button variant="ghost" onClick={undo}>
            <RiArrowGoBackLine data-icon="inline-start" />
            Undo
          </Button>
        )}
      </div>
      {draft.problem !== "" && (
        <p role="alert" className="text-sm">
          {draft.problem}
        </p>
      )}
    </div>
  )
}
