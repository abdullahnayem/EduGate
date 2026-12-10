import "server-only";
import { ApiError } from "@/lib/api/shared";

/** For optional page sections: an API failure hides the section instead of breaking the whole page. */
export async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch (e) {
    if (e instanceof ApiError) return fallback;
    throw e;
  }
}
