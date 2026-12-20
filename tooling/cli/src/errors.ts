export const exitCodes = {
  ok: 0,
  failed: 1,
  usage: 2,
  notFound: 3,
  invalid: 4,
  conflict: 5,
  unavailable: 6,
} as const

export type ErrorCode = keyof typeof exitCodes

export class CliError extends Error {
  public readonly code: ErrorCode
  public readonly details: string[]

  public constructor(code: ErrorCode, message: string, details: string[] = []) {
    super(message)
    this.name = "CliError"
    this.code = code
    this.details = details
  }

  public get exitCode(): number {
    return exitCodes[this.code]
  }
}

export function usageError(message: string, details: string[] = []) {
  return new CliError("usage", message, details)
}

export function notFound(message: string, details: string[] = []) {
  return new CliError("notFound", message, details)
}

export function invalid(message: string, details: string[] = []) {
  return new CliError("invalid", message, details)
}
