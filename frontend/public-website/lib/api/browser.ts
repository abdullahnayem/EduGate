import { PUBLIC_API_URL } from "@/lib/env";
import { parseEnvelope } from "./shared";
import { ApiError } from "./shared";

export { ApiError };

/** POST JSON from the browser to the public API. Throws ApiError (with field details on 400). */
export async function apiPost<T>(path: string, body: unknown): Promise<{ data: T; status: number }> {
  let res: Response;
  try {
    res = await fetch(`${PUBLIC_API_URL}/api/v1${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network_error", "We could not reach the server. Please check your connection and try again.");
  }
  const { data } = await parseEnvelope<T>(res);
  return { data, status: res.status };
}
