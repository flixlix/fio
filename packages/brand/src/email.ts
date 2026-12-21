import { colors } from "./mark.ts"

export type EmailAction = { label: string; url: string }

export type EmailContent = {
  subject: string
  heading: string
  paragraphs: readonly string[]
  action?: EmailAction
  code?: string
  note?: string
}

export type BrandedEmail = { subject: string; text: string; html: string }

export const emailLogo = {
  light: "/email/logo.png",
  dark: "/email/logo-dark.png",
  width: 62,
  height: 28,
}

const tone = {
  page: "#f4f6f8",
  card: "#ffffff",
  border: "#e6eaee",
  ink: colors.ink,
  body: "#404040",
  muted: "#737373",
  darkPage: "#061822",
  darkCard: "#0c2532",
  darkBorder: "#16384a",
  darkInk: "#f5f7f8",
  darkBody: "#c9d3d9",
  darkMuted: "#8ea1ad",
}

const font = `-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`

const entities: [string, string][] = [
  ["&", "&amp;"],
  ["<", "&lt;"],
  [">", "&gt;"],
  ['"', "&quot;"],
  ["'", "&#39;"],
]

const escape = (value: string) => {
  let result = value
  for (const [char, entity] of entities) {
    result = result.replaceAll(char, entity)
  }
  return result
}

const darkStyles = `@media (prefers-color-scheme: dark) {
.fio-page { background: ${tone.darkPage} !important; }
.fio-card { background: ${tone.darkCard} !important; border-color: ${tone.darkBorder} !important; }
.fio-ink { color: ${tone.darkInk} !important; }
.fio-body { color: ${tone.darkBody} !important; }
.fio-muted { color: ${tone.darkMuted} !important; border-color: ${tone.darkBorder} !important; }
.fio-link { color: ${colors.primaryDark} !important; }
.fio-button { background: ${colors.primaryDark} !important; }
.fio-button a { color: ${tone.darkPage} !important; }
.fio-logo-light { display: none !important; }
.fio-logo-dark { display: block !important; max-height: none !important; }
}`

const blocks = {
  body: {
    className: "fio-body",
    style: `margin:0 0 16px;font-family:${font};font-size:15px;line-height:24px;color:${tone.body}`,
  },
  code: {
    className: "fio-ink",
    style: `margin:8px 0 24px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:600;line-height:40px;letter-spacing:8px;color:${tone.ink}`,
  },
  note: {
    className: "fio-muted",
    style: `margin:24px 0 0;padding-top:20px;border-top:1px solid ${tone.border};font-family:${font};font-size:13px;line-height:20px;color:${tone.muted}`,
  },
}

const block = (kind: keyof typeof blocks, value: string) =>
  `<p class="${blocks[kind].className}" style="${blocks[kind].style}">${escape(value)}</p>`

const button = (action: EmailAction) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr>` +
  `<td class="fio-button" style="border-radius:12px;background:${colors.primary}">` +
  `<a href="${escape(action.url)}" style="display:inline-block;padding:13px 24px;font-family:${font};font-size:15px;font-weight:600;line-height:18px;color:#ffffff;text-decoration:none;border-radius:12px">${escape(action.label)}</a>` +
  `</td></tr></table>` +
  `<p class="fio-muted" style="margin:0;font-family:${font};font-size:13px;line-height:20px;color:${tone.muted}">Or paste this link into your browser:<br>` +
  `<a class="fio-link" href="${escape(action.url)}" style="color:${colors.primary};word-break:break-all">${escape(action.url)}</a></p>`

const logo = (origin: string) => {
  const { width, height } = emailLogo
  const light = new URL(emailLogo.light, origin).toString()
  const dark = new URL(emailLogo.dark, origin).toString()
  return (
    `<img class="fio-logo-light" src="${escape(light)}" width="${String(width)}" height="${String(height)}" alt="fio" style="display:block;border:0">` +
    `<!--[if !mso]><!--><img class="fio-logo-dark" src="${escape(dark)}" width="${String(width)}" height="${String(height)}" alt="fio" style="display:none;max-height:0;border:0"><!--<![endif]-->`
  )
}

const homeOf = (origin: string) => {
  const url = new URL(origin)
  url.hostname = url.hostname.replace(/^app\./u, "")
  return { href: url.origin, label: url.hostname }
}

const html = (content: EmailContent, origin: string) => {
  const home = homeOf(origin)
  const preview = content.paragraphs[0] ?? content.heading
  const note = content.note ?? ""
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">` +
    `<title>${escape(content.subject)}</title><style>${darkStyles}</style></head>` +
    `<body class="fio-page" style="margin:0;padding:0;background:${tone.page}">` +
    `<div style="display:none;max-height:0;overflow:hidden">${escape(preview)}</div>` +
    `<table role="presentation" class="fio-page" width="100%" cellpadding="0" cellspacing="0" style="background:${tone.page}"><tr><td align="center" style="padding:40px 16px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">` +
    `<tr><td style="padding:0 4px 20px">${logo(origin)}</td></tr>` +
    `<tr><td class="fio-card" style="background:${tone.card};border:1px solid ${tone.border};border-radius:20px;padding:36px 32px">` +
    `<h1 class="fio-ink" style="margin:0 0 12px;font-family:${font};font-size:22px;font-weight:600;line-height:30px;letter-spacing:-0.3px;color:${tone.ink}">${escape(content.heading)}</h1>${content.paragraphs
      .map((paragraph) => block("body", paragraph))
      .join("")}${
      (content.code ?? "") === "" ? "" : block("code", content.code ?? "")
    }${
      content.action ? button(content.action) : ""
    }${note === "" ? "" : block("note", note)}</td></tr>` +
    `<tr><td class="fio-muted" style="padding:20px 4px 0;font-family:${font};font-size:12px;line-height:18px;color:${tone.muted}">` +
    `fio maps your electrical panel and network cabinet. <a class="fio-link" href="${escape(home.href)}" style="color:${colors.primary};text-decoration:none">${escape(home.label)}</a>` +
    `</td></tr></table></td></tr></table></body></html>`
  )
}

const text = (content: EmailContent) =>
  [
    content.heading,
    ...content.paragraphs,
    ...((content.code ?? "") ? [content.code ?? ""] : []),
    ...(content.action
      ? [`${content.action.label}:\n${content.action.url}`]
      : []),
    ...((content.note ?? "") ? [content.note ?? ""] : []),
  ].join("\n\n")

export function brandedEmail(
  content: EmailContent,
  origin: string
): BrandedEmail {
  return {
    subject: content.subject,
    text: text(content),
    html: html(content, origin),
  }
}
