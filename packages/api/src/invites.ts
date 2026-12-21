import { brandedEmail } from "@workspace/brand/email"
import {
  acceptInvite,
  findOpenInvite,
  findSite,
  insertInvite,
} from "@workspace/db"
import type { MemberRole } from "@workspace/db"
import type { ApiDeps, ApiUser } from "./context"
import { hashToken, newId, newToken } from "./tokens"

const inviteDays = 7
const dayMs = 86_400_000

export async function sendInvite(
  deps: ApiDeps,
  input: { siteId: string; email: string; role: MemberRole; from: ApiUser }
): Promise<void> {
  const site = await findSite(deps.db, input.siteId)
  const token = newToken()
  await insertInvite(deps.db, {
    id: newId("invite"),
    siteId: input.siteId,
    email: input.email.toLowerCase(),
    role: input.role,
    tokenHash: await hashToken(token),
    expiresAt: new Date(deps.now().getTime() + inviteDays * dayMs),
    createdBy: input.from.id,
  })
  const url = new URL(`/invite/${token}`, deps.publicUrl).toString()
  const siteName = site?.name ?? "a site"
  await deps.sendEmail({
    to: input.email,
    ...brandedEmail(
      {
        subject: `${input.from.name} invited you to edit ${siteName} on fio`,
        heading: `${input.from.name} invited you to ${siteName}`,
        paragraphs: [
          `Accept to see and edit ${siteName} on fio: its electrical panel, network cabinet and labels.`,
        ],
        action: { label: "Accept invite", url },
        note: `The invite expires in ${String(inviteDays)} days. If you don't know ${input.from.name}, you can ignore this email.`,
      },
      deps.publicUrl
    ),
  })
}

export type AcceptResult =
  | { ok: true; siteId: string }
  | { ok: false; reason: "invalid" | "expired" | "other-email" }

export async function redeemInvite(
  deps: ApiDeps,
  token: string,
  user: ApiUser
): Promise<AcceptResult> {
  const invite = await findOpenInvite(deps.db, await hashToken(token))
  if (!invite) return { ok: false, reason: "invalid" }
  if (invite.expiresAt <= deps.now()) return { ok: false, reason: "expired" }
  if (invite.email !== user.email.toLowerCase()) {
    return { ok: false, reason: "other-email" }
  }
  await acceptInvite(deps.db, invite, { userId: user.id, at: deps.now() })
  return { ok: true, siteId: invite.siteId }
}
