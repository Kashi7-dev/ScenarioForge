export type PersistenceErrorCode =
  | "DATABASE_UNAVAILABLE"
  | "DATABASE_OPEN_FAILED"
  | "READ_FAILED"
  | "WRITE_FAILED"
  | "DELETE_FAILED"
  | "QUOTA_EXCEEDED"
  | "INVALID_RECORD";

export class PersistenceError extends Error {
  readonly code: PersistenceErrorCode;

  readonly originalError?: unknown;

  constructor(
    code: PersistenceErrorCode,
    message: string,
    originalError?: unknown,
  ) {
    super(message);

    this.name = "PersistenceError";

    this.code = code;

    this.originalError = originalError;
  }
}

export function normalizePersistenceError(
  error: unknown,
  fallbackCode: PersistenceErrorCode,
  fallbackMessage: string,
): PersistenceError {
  if (error instanceof PersistenceError) {
    return error;
  }

  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return new PersistenceError(
      "QUOTA_EXCEEDED",
      "Browser storage quota has been exceeded.",
      error,
    );
  }

  return new PersistenceError(fallbackCode, fallbackMessage, error);
}

export async function executePersistenceOperation<T>(
  operation: () => Promise<T>,
  code: PersistenceErrorCode,
  message: string,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw normalizePersistenceError(error, code, message);
  }
}
