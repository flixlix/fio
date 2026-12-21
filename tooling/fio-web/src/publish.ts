import { createHash } from "node:crypto"
import { readFileSync, rmSync, writeFileSync } from "node:fs"
import path from "node:path"
import { env } from "node:process"

import { sh } from "./app"
import { cropPair } from "./crop"
import { pool } from "./util"
import type { Screen } from "./verdict"

export type Published = Map<string, string>

const uploads = 4

type Store = {
  endpoint: string
  publicUrl: string
  config: string
}

function required(name: string) {
  const value = env[name] ?? ""
  if (value === "") throw new Error(`--publish needs ${name}`)
  return value
}

function openStore(scratch: string): Store {
  const account = required("R2_ACCOUNT_ID")
  const bucket = env["FIO_EVIDENCE_BUCKET"] ?? "fio-evidence"
  const key = required("R2_ACCESS_KEY_ID")
  const secret = required("R2_SECRET_ACCESS_KEY")
  const config = path.join(scratch, "evidence.curlrc")
  writeFileSync(config, `user = "${key}:${secret}"\n`, { mode: 0o600 })
  return {
    endpoint: `https://${account}.r2.cloudflarestorage.com/${bucket}`,
    publicUrl: required("FIO_EVIDENCE_URL").replace(/\/$/u, ""),
    config,
  }
}

async function upload(root: string, store: Store, file: string) {
  const hash = createHash("sha256").update(readFileSync(file)).digest("hex")
  const name = `${hash}.png`
  await sh(root, "curl", [
    "--fail-with-body",
    "--silent",
    "--show-error",
    "--config",
    store.config,
    "--aws-sigv4",
    "aws:amz:auto:s3",
    "--header",
    "Content-Type: image/png",
    "--upload-file",
    file,
    `${store.endpoint}/${name}`,
  ])
  return `${store.publicUrl}/${name}`
}

export async function publishEvidence(
  root: string,
  screens: readonly Screen[],
  options: { scratch: string }
): Promise<Published> {
  const store = openStore(options.scratch)
  try {
    const pairs = screens.flatMap((s) => {
      const cropped = cropPair(s)
      const after: [string, string] = [s.after.file, cropped.after]
      return s.before !== null && cropped.before !== null
        ? [[s.before.file, cropped.before] as [string, string], after]
        : [after]
    })
    const links = await pool(pairs, uploads, async ([file, cropped]) => {
      const url = await upload(root, store, cropped)
      return [file, url] as const
    })
    return new Map(links)
  } finally {
    rmSync(store.config, { force: true })
  }
}
