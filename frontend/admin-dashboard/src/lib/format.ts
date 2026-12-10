const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** The API returns UTC timestamps; some without a trailing Z. Treat date-times without an offset as UTC. */
export function parseApiDate(v: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T00:00:00`);
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(v) ? v : `${v}Z`);
}
export function fmtDate(v: string | null | undefined): string { return v ? dateFmt.format(parseApiDate(v)) : "—"; }
export function fmtDateTime(v: string | null | undefined): string { return v ? dateTimeFmt.format(parseApiDate(v)) : "—"; }

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function fmtMoney(amount: number | null, currency: string | null): string {
  if (amount === null || amount === undefined) return "—";
  try { return new Intl.NumberFormat("en-GB", { style: "currency", currency: currency ?? "GBP", maximumFractionDigits: 0 }).format(amount); } catch { return `${amount} ${currency ?? ""}`; }
}

export function slugify(v: string): string {
  return v.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

/** Local `datetime-local` value (YYYY-MM-DDTHH:mm) from an API UTC date. */
export function toLocalInput(v: string | null | undefined): string {
  if (!v) return "";
  const d = parseApiDate(v);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fromLocalInput(v: string): string | null {
  return v ? new Date(v).toISOString() : null;
}
