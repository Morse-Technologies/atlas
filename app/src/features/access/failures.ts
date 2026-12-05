import { ApiError } from "@/lib/api";

const WRONG_CODE = "That code isn't right. Check the latest one and try again.";
const UNREACHABLE = "Atlas couldn't be reached. Try again in a moment.";

/** A wrong password, an unknown email and a locked account all answer 401 alike; anything else is a fault. */
export function signInMessage(err: unknown, wrongCredentials: string): string {
  if (isRejectedCredentials(err)) return wrongCredentials;
  if (isRequestProblem(err)) return err.message;
  return UNREACHABLE;
}

export const codeMessage = (err: unknown) => signInMessage(err, WRONG_CODE);

/** What the server says when creating the administrator or the first source fails. */
export function setupMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409) return "Atlas is already set up. Sign in instead.";
  return codeMessage(err);
}

const isRejectedCredentials = (err: unknown) =>
  (err instanceof ApiError && err.status === 401) || (err instanceof Error && err.message === "Invalid credentials"); // the demo adapter

const isRequestProblem = (err: unknown): err is ApiError => err instanceof ApiError && err.status < 500;
