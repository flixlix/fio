export type Finding = {
  readonly file: string
  readonly line?: number
  readonly message: string
}

export type RepoFile = {
  readonly path: string
  readonly read: () => Buffer
}
