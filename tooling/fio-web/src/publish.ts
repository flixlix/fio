import { rmSync } from "node:fs"
import path from "node:path"

import { exec, sh } from "./app"
import { cropPair } from "./crop"
import { inSequence } from "./util"
import type { Screen } from "./verdict"

export type Published = Map<string, string>

async function repoSlug(root: string) {
  const url = await sh(root, "git", ["remote", "get-url", "origin"])
  const parts = url.replace(/\.git$/u, "").split(/[/:]/u)
  return parts.slice(-2).join("/")
}

async function parentCommit(root: string, ref: string) {
  const fetched = await sh(root, "git", [
    "fetch",
    "--quiet",
    "origin",
    `refs/heads/${ref}`,
  ])
    .then(() => true)
    .catch(() => false)
  if (!fetched) return null
  const sha = await sh(root, "git", [
    "rev-parse",
    "--verify",
    "--quiet",
    "FETCH_HEAD",
  ])
  return sha
}

function entries(screens: readonly Screen[]) {
  const files: [string, string, string][] = []
  for (const s of screens) {
    const name = s.id.replaceAll("/", "--")
    const cropped = cropPair(s)
    if (s.before !== null && cropped.before !== null) {
      files.push([s.before.file, cropped.before, `${name}--before.png`])
    }
    files.push([s.after.file, cropped.after, `${name}--after.png`])
  }
  return files
}

async function stage(
  root: string,
  files: readonly [string, string, string][],
  env: Record<string, string>
) {
  await exec({ cwd: root, command: "git", args: ["read-tree", "--empty"], env })
  await inSequence(files, async ([, cropped, target]) => {
    const blob = await sh(root, "git", ["hash-object", "-w", cropped])
    const args = [
      "update-index",
      "--add",
      "--cacheinfo",
      `100644,${blob},${target}`,
    ]
    await exec({ cwd: root, command: "git", args, env })
  })
  const tree = await exec({
    cwd: root,
    command: "git",
    args: ["write-tree"],
    env,
  })
  return tree
}

export async function publishEvidence(
  root: string,
  screens: readonly Screen[],
  options: { branch: string; head: string; scratch: string }
): Promise<Published> {
  const ref = `evidence/${options.branch}`
  const index = path.join(options.scratch, "evidence.index")
  rmSync(index, { force: true })
  const files = entries(screens)
  const tree = await stage(root, files, { GIT_INDEX_FILE: index })
  const parent = await parentCommit(root, ref)
  const message = `Evidence for ${options.branch} at ${options.head}`
  const commit = await sh(root, "git", [
    "commit-tree",
    tree,
    ...(parent === null ? [] : ["-p", parent]),
    "-m",
    message,
  ])
  await sh(root, "git", [
    "push",
    "--quiet",
    "origin",
    `${commit}:refs/heads/${ref}`,
  ])
  const slug = await repoSlug(root)
  return new Map(
    files.map(([file, , target]) => [
      file,
      `https://github.com/${slug}/blob/${ref}/${target}?raw=true`,
    ])
  )
}
