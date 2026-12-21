import { writeFileSync } from "node:fs"
import path from "node:path"

import type { Screen, Verdict } from "./verdict"

export type Range = { base: string | null; head: string }

export type ImageLink = (file: string) => string

function rowLabel(screen: Screen) {
  const { viewport, theme } = screen.after.variant
  return `${viewport}${theme === "dark" ? " dark" : ""} ${screen.after.path}`
}

export function summaryLine(result: Verdict, compared = true) {
  const t = result.fresh
  return [
    `console ${String(t.console)}`,
    `requests ${String(t.requests)}`,
    `overflow ${String(t.overflow)}`,
    `layout shift ${String(t.layoutShift)}`,
    `a11y ${String(t.a11y)}`,
    `links ${String(t.links)}`,
    ...(t.flows > 0 ? [`failed flows ${String(t.flows)}`] : []),
    compared
      ? `${String(result.unchanged)} screens unchanged`
      : `${String(result.screens.length)} screens`,
  ].join(" · ")
}

function rangeText(range: Range) {
  return range.base === null
    ? `\`${range.head}\``
    : `\`${range.base}..${range.head}\``
}

export const mainLimit = 2

function weight(screen: Screen) {
  return screen.diff?.ratio ?? 1
}

export function mainScreens(changed: readonly Screen[]) {
  const ranked = changed.toSorted((a, b) => weight(b) - weight(a))
  const seen = new Set<string>()
  const main: Screen[] = []
  for (const screen of ranked) {
    const key = `${screen.after.variant.viewport} ${screen.after.path}`
    if (main.length < mainLimit && !seen.has(key)) {
      seen.add(key)
      main.push(screen)
    }
  }
  return main
}

function table(screens: readonly Screen[], link: ImageLink) {
  return [
    "| | Before | After |",
    "| --- | --- | --- |",
    ...screens.map(
      (s) =>
        `| ${rowLabel(s)} | ${s.before ? `![](${link(s.before.file)})` : "new"} | ![](${link(s.after.file)}) |`
    ),
  ]
}

function details(rest: readonly Screen[], link: ImageLink) {
  if (rest.length === 0) return []
  const noun = rest.length === 1 ? "screen" : "screens"
  return [
    "<details>",
    `<summary>${String(rest.length)} more changed ${noun}</summary>`,
    "",
    ...table(rest, link),
    "",
    "</details>",
    "",
  ]
}

export function evidence(result: Verdict, range: Range, link: ImageLink) {
  const main = mainScreens(result.changed)
  const rest = result.changed.filter((s) => !main.includes(s))
  const problems = result.regressions.map(
    (r) => `- ${r.kind}: ${r.id}: ${r.detail}`
  )
  return [
    `**fio-web: ${result.verdict}** · ${rangeText(range)}`,
    "",
    ...(main.length > 0 ? [...table(main, link), ""] : []),
    ...details(rest, link),
    summaryLine(result, range.base !== null),
    ...(problems.length > 0 ? ["", ...problems] : []),
  ].join("\n")
}

const style =
  "body{font:14px system-ui;margin:16px;background:#fff;color:#111}@media(prefers-color-scheme:dark){body{background:#111;color:#eee}}figure{margin:0}img{max-width:100%;border:1px solid #8884}section{margin:24px 0}.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}"

function escape(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}

function figure(caption: string, file: string | null, out: string) {
  if (file === null) {
    return `<figure><figcaption>${caption}</figcaption><p>none</p></figure>`
  }
  return `<figure><figcaption>${caption}</figcaption><img src="${escape(path.relative(out, file))}" alt="${caption}"></figure>`
}

function screenHtml(screen: Screen, out: string) {
  const ratio = screen.diff
    ? ` · ${(screen.diff.ratio * 100).toFixed(2)}% pixels`
    : ""
  return `<section><h2>${escape(rowLabel(screen))}${ratio}</h2><div class="row">${figure("Before", screen.before?.file ?? null, out)}${figure("After", screen.after.file, out)}${figure("Diff", screen.diff?.changed === true ? screen.diff.file : null, out)}</div></section>`
}

export function writeReport(result: Verdict, range: Range, out: string) {
  const markdown = evidence(result, range, (file) => path.relative(out, file))
  writeFileSync(path.join(out, "report.md"), `${markdown}\n`)
  const shown = result.changed.length > 0 ? result.changed : result.screens
  const problems = result.regressions
    .map((r) => `<li>${escape(`${r.kind}: ${r.id}: ${r.detail}`)}</li>`)
    .join("")
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>fio-web ${result.verdict}</title><style>${style}</style></head><body><h1>fio-web: ${result.verdict}</h1><p>${escape(rangeText(range))} · ${escape(summaryLine(result, range.base !== null))}</p><ul>${problems}</ul>${shown.map((s) => screenHtml(s, out)).join("")}</body></html>`
  writeFileSync(path.join(out, "index.html"), html)
  writeFileSync(
    path.join(out, "summary.json"),
    `${JSON.stringify({ range, ...result }, null, 2)}\n`
  )
  return markdown
}
