import type { Database, MemberRole } from "@workspace/db"
import { memberRole } from "@workspace/db"
import type { ReadPhotos } from "@workspace/photo"
import type { TranslateLabels } from "@workspace/translate"
import { HTTPException } from "hono/http-exception"
import { status } from "./status"

export type ApiUser = {
  id: string
  email: string
  name: string
}

export type ApiEmail = {
  to: string
  subject: string
  text: string
  html: string
}

export type ApiDeps = {
  db: Database
  user: ApiUser | null
  publicUrl: string
  now: () => Date
  sendEmail: (email: ApiEmail) => Promise<void>
  readPhotos: ReadPhotos | null
  translateLabels: TranslateLabels | null
}

export function requireUser(deps: ApiDeps): ApiUser {
  if (!deps.user) {
    throw new HTTPException(status.unauthorized, { message: "Sign in first" })
  }
  return deps.user
}

export async function requireRole(
  deps: ApiDeps,
  siteId: string,
  roles: readonly MemberRole[]
): Promise<{ user: ApiUser; role: MemberRole }> {
  const user = requireUser(deps)
  const role = await memberRole(deps.db, siteId, user.id)
  if (role === null) {
    throw new HTTPException(status.notFound, { message: "Site not found" })
  }
  if (!roles.includes(role)) {
    throw new HTTPException(status.forbidden, {
      message: "Not allowed for your role",
    })
  }
  return { user, role }
}

export const anyMember: readonly MemberRole[] = ["owner", "editor"]
export const ownerOnly: readonly MemberRole[] = ["owner"]

export function siteEtag(siteId: string, version: number, scope = "member") {
  return `W/"${scope}:${siteId}:${String(version)}"`
}
