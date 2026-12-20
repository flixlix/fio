export type Finding = { file: string; line?: number; message: string }

export type CheckResult = { errors: Finding[]; warnings: Finding[] }

export type RepoFile = { path: string; read: () => Buffer }
