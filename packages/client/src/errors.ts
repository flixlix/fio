export class OfflineError extends Error {
  public constructor(cause: unknown) {
    super("The server could not be reached", { cause })
    this.name = "OfflineError"
  }
}
