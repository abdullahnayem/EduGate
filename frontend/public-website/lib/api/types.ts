export type PublishStatus = "Draft" | "Published" | "Archived";

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  meta: PageMeta | null;
  error: { code: string; message: string; details: Record<string, string[]> | null } | null;
  traceId?: string;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}

export interface MediaRef {
  id: number;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}

export interface Seo {
  title: string | null;
  description: string | null;
  canonicalUrl: string | null;
  ogImage: MediaRef | null;
  noIndex: boolean;
}

export interface PublicSettings {
  settings: Record<string, string | null>;
  logo: MediaRef | null;
  defaultOgImage: MediaRef | null;
}

export interface DestinationSummary {
  id: number;
  slug: string;
  country: string;
  name: string;
  tagline: string | null;
  summary: string | null;
  themeColor: string | null;
  hero: MediaRef | null;
  universityCount: number;
  status: PublishStatus;
}

export interface DestinationSection {
  id: number;
  key: string;
  title: string;
  contentHtml: string | null;
  sortOrder: number;
  isVisible: boolean;
  officialSourceUrl: string | null;
  lastVerifiedOn: string | null;
}

export interface DestinationFaq {
  id: number;
  question: string;
  answerHtml: string;
  sortOrder: number;
}

export interface DestinationDetail extends DestinationSummary {
  sections: DestinationSection[];
  faqs: DestinationFaq[];
  seo: Seo | null;
  updatedAt: string;
}

export interface ServiceItem {
  id: number;
  slug: string;
  title: string;
  summary: string | null;
  descriptionHtml: string | null;
  icon: string | null;
  offerings: string[];
  image: MediaRef | null;
  sortOrder: number;
  status: PublishStatus;
  seo: Seo | null;
}

export interface UniversityListItem {
  id: number;
  slug: string;
  name: string;
  country: string;
  type: string;
  city: string | null;
  locationText: string | null;
  websiteUrl: string | null;
  logo: MediaRef | null;
  isFeatured: boolean;
  courseCount: number;
  status: PublishStatus;
}

export interface Course {
  id: number;
  universityId: number;
  universityName: string | null;
  name: string;
  level: string;
  subject: string;
  duration: string | null;
  tuitionFee: number | null;
  currency: string | null;
  tuitionNote: string | null;
  entryRequirements: string | null;
  englishRequirements: string | null;
  applicationInfo: string | null;
  intakes: string | null;
  status: PublishStatus;
}

export interface Scholarship {
  id: number;
  universityId: number;
  name: string;
  descriptionHtml: string | null;
  amount: number | null;
  currency: string | null;
  eligibility: string | null;
  deadline: string | null;
  infoUrl: string | null;
  status: PublishStatus;
}

export interface UniversityDetail extends Omit<UniversityListItem, "courseCount"> {
  region: string | null;
  descriptionHtml: string | null;
  tuitionInfoHtml: string | null;
  admissionRequirementsHtml: string | null;
  scholarshipSummaryHtml: string | null;
  cover: MediaRef | null;
  sortOrder: number;
  partnershipSource: string | null;
  courses: Course[];
  scholarships: Scholarship[];
  media: { id: number; media: MediaRef; caption: string | null; sortOrder: number }[];
  seo: Seo | null;
  updatedAt: string;
}

export interface UniversityFilterOptions {
  countries: string[];
  levels: string[];
  subjects: string[];
  types: string[];
}

export interface BlogListItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  featuredImage: MediaRef | null;
  categoryName: string | null;
  categorySlug: string | null;
  country: string | null;
  publishedAt: string | null;
  isFeatured: boolean;
  authorName: string | null;
}

export interface BlogDetail extends Omit<BlogListItem, "isFeatured"> {
  contentHtml: string;
  updatedAt: string;
  tags: string[];
  seo: Seo | null;
  related: BlogListItem[];
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
}

export interface Faq {
  id: number;
  category: string;
  question: string;
  answerHtml: string;
  sortOrder: number;
  status: PublishStatus;
  destinationId: number | null;
}

export interface PublicStatistic {
  id: number;
  label: string;
  value: string;
  description: string | null;
}

export interface PublicTestimonial {
  id: number;
  studentName: string;
  universityName: string | null;
  country: string | null;
  feedback: string;
  image: MediaRef | null;
  isFeatured: boolean;
}

export interface PageSection {
  id: number;
  key: string;
  title: string | null;
  subtitle: string | null;
  bodyHtml: string | null;
  dataJson: string | null;
  media: MediaRef | null;
  sortOrder: number;
  isVisible: boolean;
}

export interface CmsPage {
  id: number;
  slug: string;
  title: string;
  summary: string | null;
  htmlContent: string | null;
  status: PublishStatus;
  sections: PageSection[];
  seo: Seo | null;
  updatedAt: string;
}

export interface SitemapEntry {
  path: string;
  lastModified: string;
  changeFrequency: string;
  priority: number;
}

export interface ResolvedRedirect {
  to: string;
  statusCode: number;
}

export interface SubmissionResult {
  referenceNumber: string;
  message: string;
  duplicate: boolean;
}
