import { rmSync } from "node:fs"
import path from "node:path"

import { exec, sh } from "./app"
import { inSequence } from "./util"
import type { Screen } from "./verdict"

const evidenceBranch = "evidence"

export type Published = Map<string, string>

async function repoSlug(root: string) {
  const url = await sh(root, "git", ["remote", "get-url", "origin"])
  const parts = url.replace(/\.git$/u, "").split(/[/:]/u)
  return parts.slice(-2).join("/")
}

async function parentCommit(root: string) {
  await sh(root, "git", ["fetch", "--quiet", "origin", evidenceBranch]).catch(
    () => ""
  )
  return sh(root, "git", [
    "rev-parse",
    "--verify",
    "--quiet",
    `origin/${evidenceBranch}`,
  ]).catch(() => "")
}

function entries(screens: readonly Screen[], prefix: string) {
  const files: [string, string][] = []
  for (const s of screens) {
    const name = s.id.replaceAll("/", "--")
    if (s.before) files.push([s.before.file, `${prefix}/${name}--before.png`])
    files.push([s.after.file, `${prefix}/${name}--after.png`])
  }
  return files
}

async function stage(
  root: string,
  files: readonly [string, string][],
  env: Record<string, string>
) {
  await inSequence(files, async ([file, target]) => {
    const blob = await sh(root, "git", ["hash-object", "-w", file])
    const args = [
      "update-index",
      "--add",
      "--cacheinfo",
      `100644,${blob},${target}`,
    ]
    await exec({ cwd: root, command: "git", args, env })
  })
}

export async function publishEvidence(
  root: string,
  screens: readonly Screen[],
  options: { branch: string; head: string; scratch: string }
): Promise<Published> {
  const index = path.join(options.scratch, "evidence.index")
  rmSync(index, { force: true })
  const env = { GIT_INDEX_FILE: index }
  const parent = await parentCommit(root)
  await exec({
    cwd: root,
    command: "git",
    args: parent === "" ? ["read-tree", "--empty"] : ["read-tree", parent],
    env,
  })
  await exec({
    cwd: root,
    command: "git",
    args: [
      "rm",
      "--cached",
      "-r",
      "--quiet",
      "--ignore-unmatch",
      options.branch,
    ],
    env,
  })
  const files = entries(screens, options.branch)
  await stage(root, files, env)
  const tree = await exec({
    cwd: root,
    command: "git",
    args: ["write-tree"],
    env,
  })
  const message = `Evidence for ${options.branch} at ${options.head}`
  const commit = await sh(root, "git", [
    "commit-tree",
    tree,
    ...(parent === "" ? [] : ["-p", parent]),
    "-m",
    message,
  ])
  await sh(root, "git", [
    "push",
    "--quiet",
    "origin",
    `${commit}:refs/heads/${evidenceBranch}`,
  ])
  const slug = await repoSlug(root)
  return new Map(
    files.map(([file, target]) => [
      file,
      `https://github.com/${slug}/blob/${evidenceBranch}/${target}?raw=true`,
    ])
  )
}
