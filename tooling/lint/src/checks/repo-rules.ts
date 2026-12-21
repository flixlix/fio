type Rule = readonly [RegExp, string]

export const forbiddenPaths: readonly Rule[] = [
  [
    /^\.agents\//u,
    "Agent skills stay out of git. Remove .agents/ from the index (git rm -r --cached .agents).",
  ],
  [
    /^\.claude\/(?!skills\/pr\/)/u,
    "Agent settings stay out of git. Remove .claude/ from the index (git rm -r --cached .claude).",
  ],
  [
    /(?:^|\/)skills-lock\.json$/u,
    "skills-lock.json stays out of git. Remove it from the index.",
  ],
  [
    /(?:^|\/)\.env(?:\.(?!example$)[\w.-]+)?$/u,
    "Env files hold secrets. Remove it from the index and keep it local; commit a .env.example instead.",
  ],
  [
    /satoshi/iu,
    "Satoshi's licence doesn't allow committing it. Use Geist (OFL) instead.",
  ],
]

export const secretPatterns: readonly Rule[] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/u, "private key"],
  [/\bAKIA[0-9A-Z]{16}\b/u, "AWS access key"],
  [/\bgh[opsru]_[A-Za-z0-9]{36,}\b/u, "GitHub token"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/u, "Slack token"],
  [/\bsk-(?:ant-|proj-)?[\w-]{24,}\b/u, "API secret key"],
  [/\bAIza[\w-]{35}\b/u, "Google API key"],
]

export const swiftRules: readonly Rule[] = [
  [/\btry!/u, "Avoid try!. Use do/catch or try? and handle the failure."],
  [
    /[\w)\]]\s+as!\s/u,
    "Avoid as!. Use as? with a guard so a bad value can't crash the app.",
  ],
  [
    /(?:^|[^\w.])print\(/u,
    "Remove print(). Use Logger from os if the message must stay.",
  ],
  [
    /\b(?:fatalError|preconditionFailure)\(/u,
    "Avoid crashing on purpose. Return an error or a fallback.",
  ],
  [
    /\b(?:UI|NS)?Color\((?:white|red|hue):/u,
    "Raw colour. Use a named colour from the asset catalog or the app's theme.",
  ],
]
