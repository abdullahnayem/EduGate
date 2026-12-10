import "server-only";
import { cache } from "react";
import { getSettings } from "@/lib/api/endpoints";
import { companyFromSettings, type CompanyInfo } from "@/lib/seo";

/** Company info from site settings (deduped per request; the underlying fetch is cached for 60s). */
export const getCompany = cache(async (): Promise<CompanyInfo> => companyFromSettings(await getSettings()));
