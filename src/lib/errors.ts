export class AttesthookError extends Error {
  constructor(
    message: string,
    readonly exitCode: 1 | 2 | 3 | 4 = 3,
    readonly reasonCode = "INTEGRATION_ERROR",
  ) {
    super(message);
    this.name = "AttesthookError";
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
