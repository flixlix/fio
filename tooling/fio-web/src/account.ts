import type { Site } from "@workspace/core"
import { request } from "playwright-core"
import type { APIRequestContext, BrowserContext } from "playwright-core"

import { inSequence } from "./util"

export const account = {
  name: "fio-web",
  email: "fio-web@fio.test",
  password: "fio-web-local-password",
}

async function expectOk(
  label: string,
  call: Promise<{
    ok: () => boolean
    status: () => number
    text: () => Promise<string>
  }>
) {
  const response = await call
  if (!response.ok()) {
    const body = await response.text()
    throw new Error(
      `${label} answered ${String(response.status())}: ${body.slice(0, 300)}`
    )
  }
}

async function postJson(api: APIRequestContext, url: string, data: unknown) {
  const response = await api.post(url, {
    data,
    headers: { origin: new URL(url).origin },
  })
  return response
}

export async function prepareAccount(url: string, sites: readonly Site[]) {
  const api = await request.newContext()
  try {
    await expectOk(
      "Sign-up",
      postJson(api, `${url}/api/auth/sign-up/email`, account)
    )
    await inSequence(sites, async (site) => {
      await expectOk(
        `Creating ${site.id}`,
        postJson(api, `${url}/api/v1/sites`, site)
      )
    })
  } finally {
    await api.dispose()
  }
}

export async function signIn(context: BrowserContext, url: string) {
  const { email, password } = account
  await expectOk(
    "Sign-in",
    postJson(context.request, `${url}/api/auth/sign-in/email`, {
      email,
      password,
    })
  )
}

export const signedInStorage: Record<string, string> = { "fio:mode": "remote" }
