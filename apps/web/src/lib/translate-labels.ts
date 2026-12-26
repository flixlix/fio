import { ApiError } from "@workspace/client"

import { apiClient } from "@/lib/repository"

export type Translated =
  | { status: "translated"; labels: ReadonlyMap<string, string> }
  | { status: "signed-out" }
  | { status: "failed"; message: string }

const unauthorized = 401

function failed(error: unknown): Translated {
  if (!(error instanceof ApiError)) {
    return {
      status: "failed",
      message: "fio can’t be reached right now. Try again in a moment.",
    }
  }
  return error.status === unauthorized
    ? { status: "signed-out" }
    : { status: "failed", message: error.message }
}

export async function translateWithClaude(
  language: string,
  labels: readonly string[]
): Promise<Translated> {
  try {
    const translated = await apiClient().translateLabels(language, labels)
    return { status: "translated", labels: translated }
  } catch (error) {
    return failed(error)
  }
}
