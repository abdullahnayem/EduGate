/** Browser-visible API base. Empty string = same origin (`/api/...` behind the reverse proxy). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export function mediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `${API_URL}${url}`;
}
