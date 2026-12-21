import { rmSync } from "node:fs"
import path from "node:path"

import { exec, sh } from "./app"
import { inSequence } from "./util"
import type { Screen } from "./verdict"

export type Published = Map<string, string>

const folder = ".evidence"

async function repoSlug(root: string) {
  const url = await sh(root, "git", ["remote", "get-url", "origin"])
  const parts = url.replace(/\.git$/u, "").split(/[/:]/u)
  return parts.slice(-2).join("/")
}

function entries(screens: readonly Screen[]) {
  const files: [string, string][] = []
  for (const s of screens) {
    const name = s.id.replaceAll("/", "--")
    if (s.before) files.push([s.before.file, `${name}--before.png`])
    files.push([s.after.file, `${name}--after.png`])
  }
  return files
}

async function stage(
  root: string,
  files: readonly [string, string][],
  { head, env }: { head: string; env: Record<string, string> }
) {
  await exec({ cwd: root, command: "git", args: ["read-tree", head], env })
  await inSequence(files, async ([file, target]) => {
    const blob = await sh(root, "git", ["hash-object", "-w", file])
    const args = [
      "update-index",
      "--add",
      "--cacheinfo",
      `100644,${blob},${folder}/${target}`,
    ]
    await exec({ cwd: root, command: "git", args, env })
  })
  return exec({ cwd: root, command: "git", args: ["write-tree"], env })
}

async function commit(
  root: string,
  step: { tree: string; parent: string; message: string }
) {
  const args = ["commit-tree", step.tree, "-p", step.parent, "-m", step.message]
  const sha = await sh(root, "git", args)
  return sha
}

export async function publishEvidence(
  root: string,
  screens: readonly Screen[],
  options: { scratch: string }
): Promise<Published> {
  const head = await sh(root, "git", ["rev-parse", "--verify", "HEAD"])
  const index = path.join(options.scratch, "evidence.index")
  rmSync(index, { force: true })
  const files = entries(screens)
  const tree = await stage(root, files, {
    head,
    env: { GIT_INDEX_FILE: index },
  })
  const added = await commit(root, {
    tree,
    parent: head,
    message: "chore: add screen evidence",
  })
  const original = await sh(root, "git", ["rev-parse", `${head}^{tree}`])
  const dropped = await commit(root, {
    tree: original,
    parent: added,
    message: "chore: drop screen evidence",
  })
  await sh(root, "git", ["update-ref", "HEAD", dropped, head])
  await sh(root, "git", ["push", "--quiet", "origin", "HEAD"])
  const slug = await repoSlug(root)
  return new Map(
    files.map(([file, target]) => [
      file,
      `https://github.com/${slug}/blob/${added}/${folder}/${target}?raw=true`,
    ])
  )
}
