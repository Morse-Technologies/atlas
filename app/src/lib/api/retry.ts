import { ApiError } from "./http";

const MAX_WRITE_RETRIES = 2;
const FIRST_SERVER_ERROR = 500;

/** A write is worth repeating when it may never have been answered; a refusal (4xx) would only be refused again. */
export function shouldRetryWrite(failures: number, error: unknown): boolean {
  const refused = error instanceof ApiError && error.status < FIRST_SERVER_ERROR;
  return !refused && failures < MAX_WRITE_RETRIES;
}
