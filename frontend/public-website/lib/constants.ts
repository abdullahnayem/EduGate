/** EduGate supports exactly three destinations. Nothing else may appear on the site. */
export const COUNTRIES = ["UK", "Australia", "Japan"] as const;
export type Country = (typeof COUNTRIES)[number];

export interface DestinationLink {
  country: Country;
  slug: string;
  href: string;
  label: string;
  short: string;
}

export const DESTINATIONS: readonly DestinationLink[] = [
  { country: "UK", slug: "study-in-uk", href: "/study-in-uk", label: "Study in the UK", short: "United Kingdom" },
  { country: "Australia", slug: "study-in-australia", href: "/study-in-australia", label: "Study in Australia", short: "Australia" },
  { country: "Japan", slug: "study-in-japan", href: "/study-in-japan", label: "Study in Japan", short: "Japan" },
] as const;

export function isCountry(value: unknown): value is Country {
  return typeof value === "string" && (COUNTRIES as readonly string[]).includes(value);
}

export function normalizeCountry(value: string | undefined | null): Country | undefined {
  if (!value) return undefined;
  const v = value.trim().toLowerCase();
  return COUNTRIES.find((c) => c.toLowerCase() === v || (c === "UK" && (v === "united kingdom" || v === "gb")));
}

export const DEGREE_LEVELS = [
  { value: "Foundation", label: "Foundation" },
  { value: "Undergraduate", label: "Undergraduate (Bachelor's)" },
  { value: "Postgraduate", label: "Postgraduate (Master's)" },
  { value: "Doctorate", label: "Doctorate (PhD)" },
  { value: "Diploma", label: "Diploma" },
  { value: "LanguageCourse", label: "Language course" },
] as const;

export const ENGLISH_TEST_STATUSES = [
  { value: "NotTaken", label: "Not taken yet" },
  { value: "Planning", label: "Planning to take" },
  { value: "Booked", label: "Test booked" },
  { value: "Completed", label: "Completed" },
  { value: "Exempt", label: "Exempt / not required" },
] as const;

export const CONSULTATION_MODES = [
  { value: "Online", label: "Online (video call)" },
  { value: "Phone", label: "Phone call" },
  { value: "Office", label: "Visit an office" },
] as const;

export const INSTITUTION_TYPES = [
  { value: "University", label: "University" },
  { value: "College", label: "College" },
  { value: "JapaneseLanguageSchool", label: "Japanese language school" },
] as const;

export function institutionTypeLabel(value: string): string {
  return INSTITUTION_TYPES.find((t) => t.value === value)?.label ?? value;
}

export function countryLabel(country: string): string {
  return country === "UK" ? "United Kingdom" : country;
}
