import { z } from "zod"
import { ApiError } from "./api-error"
import { OfflineError } from "./errors"

const errorSchema = z.object({ error: z.string() })
const serverError = 500

async function failure(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null)
  const parsed = errorSchema.safeParse(body)
  return new ApiError(
    response.status,
    parsed.success ? parsed.data.error : response.statusText
  )
}

export async function expectOk(response: Response): Promise<Response> {
  if (response.status >= serverError) {
    throw new OfflineError(await failure(response))
  }
  if (!response.ok) throw await failure(response)
  return response
}
