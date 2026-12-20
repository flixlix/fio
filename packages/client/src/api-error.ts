export class ApiError extends Error {
  public readonly status: number

  public constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}
