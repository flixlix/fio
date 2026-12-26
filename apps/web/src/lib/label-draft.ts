import {
  capitalizeLabels,
  labelOps,
  labelsToTranslate,
  translateLabels,
} from "@workspace/core"
import type { LabelEdits } from "@workspace/core"
import { languages } from "@workspace/translate/languages"
import type { Language } from "@workspace/translate/languages"
import { useState } from "react"

import { useEditor } from "@/lib/editor"
import { repositoryMode } from "@/lib/repository"
import { translateWithClaude } from "@/lib/translate-labels"

type Draft = { edits: LabelEdits; before: LabelEdits | null }

export function useLabelDraft() {
  const { site, run } = useEditor()
  const [draft, setDraft] = useState<Draft>({ edits: {}, before: null })
  const [translating, setTranslating] = useState(false)
  const [problem, setProblem] = useState("")
  const [signedIn, setSignedIn] = useState(() => repositoryMode() === "remote")
  const { edits, before } = draft
  const toTranslate = labelsToTranslate(site, edits)

  const change = (next: LabelEdits) => {
    setDraft({ edits: next, before: edits })
  }

  const translate = async (language: Language) => {
    setTranslating(true)
    setProblem("")
    const result = await translateWithClaude(language, toTranslate)
    setTranslating(false)
    if (result.status === "signed-out") setSignedIn(false)
    else if (result.status === "failed") setProblem(result.message)
    else if (toTranslate.every((label) => result.labels.get(label) === label)) {
      setProblem(`The labels are already in ${languages[language]}.`)
    } else change(translateLabels(site, edits, result.labels))
  }

  return {
    site,
    edits,
    signedIn,
    translating,
    problem,
    isChanged: labelOps(site, edits).length > 0,
    canTranslate: toTranslate.length > 0,
    type: (id: string, label: string) => {
      setDraft({ edits: { ...edits, [id]: label }, before: null })
    },
    handleCapitalize: () => {
      setProblem("")
      const next = capitalizeLabels(site, edits)
      if (Object.keys(next).some((id) => next[id] !== edits[id])) change(next)
    },
    translate,
    undo:
      before === null
        ? null
        : () => {
            setDraft({ edits: before, before: null })
          },
    save: () => run(labelOps(site, edits), { undoLabel: "Labels saved" }),
  }
}

export type LabelDraft = ReturnType<typeof useLabelDraft>
