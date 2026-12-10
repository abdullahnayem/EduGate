// DTO shapes mirror backend/src/EduGate.Application/Features/**. JSON enums are strings.

export const COUNTRIES = ["UK", "Australia", "Japan"] as const;
export type Country = (typeof COUNTRIES)[number];
export const COUNTRY_LABEL: Record<Country, string> = { UK: "United Kingdom", Australia: "Australia", Japan: "Japan" };

export const PUBLISH_STATUSES = ["Draft", "Published", "Archived"] as const;
export type PublishStatus = (typeof PUBLISH_STATUSES)[number];

export const APPROVAL_STATUSES = ["Pending", "Approved", "Rejected"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const ENQUIRY_STATUSES = ["New", "Contacted", "FollowUpRequired", "Qualified", "ApplicationStarted", "Converted", "Closed", "Rejected"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const BOOKING_STATUSES = ["Requested", "Confirmed", "Rescheduled", "Completed", "Cancelled", "NoShow"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const CONTACT_STATUSES = ["New", "Read", "Replied", "Archived"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const DEGREE_LEVELS = ["Foundation", "Undergraduate", "Postgraduate", "Doctorate", "Diploma", "LanguageCourse"] as const;
export type DegreeLevel = (typeof DEGREE_LEVELS)[number];

export const INSTITUTION_TYPES = ["University", "JapaneseLanguageSchool", "College"] as const;
export type InstitutionType = (typeof INSTITUTION_TYPES)[number];

export const ENGLISH_TEST_STATUSES = ["NotTaken", "Planning", "Booked", "Completed", "Exempt"] as const;
export type EnglishTestStatus = (typeof ENGLISH_TEST_STATUSES)[number];

export const CONSULTATION_MODES = ["Online", "Phone", "Office"] as const;
export type ConsultationMode = (typeof CONSULTATION_MODES)[number];

export const ROLES = ["SuperAdmin", "Admin", "ContentEditor", "Counselor"] as const;
export type Role = (typeof ROLES)[number];

export const CURRENCIES = ["GBP", "AUD", "JPY"] as const;

export interface PageMeta { page: number; pageSize: number; totalCount: number; totalPages: number }
export interface Paged<T> { items: T[]; meta: PageMeta }

export interface MediaRef { id: number; url: string; alt: string | null; width: number | null; height: number | null }
export interface SeoDto { title: string | null; description: string | null; canonicalUrl: string | null; ogImage: MediaRef | null; noIndex: boolean }
export interface SeoInput { title: string; description: string; canonicalUrl: string; ogImageId: number | null; noIndex: boolean }

export interface CurrentUser { id: string; email: string; fullName: string; roles: Role[] }
export interface LoginResponse { accessToken: string; accessTokenExpiresAt: string; user: CurrentUser }

export interface CountItem { label: string; count: number }
export interface Dashboard {
  totalEnquiries: number; newEnquiries: number; pendingEnquiries: number; unreadContactMessages: number; totalContactMessages: number;
  pendingConsultations: number; totalConsultations: number; totalUniversities: number; publishedBlogs: number; pendingTestimonials: number;
  enquiriesByStatus: CountItem[]; enquiriesByCountry: CountItem[];
  recentEnquiries: { id: number; referenceNumber: string; fullName: string; country: Country; status: EnquiryStatus; createdAt: string }[];
  recentActivity: { id: number; at: string; action: string; entityType: string; entityId: string | null; userEmail: string | null }[];
}

export interface Note { id: number; note: string; authorName: string | null; createdAt: string }
export interface StaffMember { id: string; fullName: string; email: string }

export interface EnquiryListItem {
  id: number; referenceNumber: string; fullName: string; email: string; phone: string; preferredCountry: Country; studyLevel: DegreeLevel;
  status: EnquiryStatus; assignedToUserId: string | null; assignedToName: string | null; source: string; createdAt: string;
}
export interface EnquiryDetail extends Omit<EnquiryListItem, "studyLevel"> {
  studyLevel: DegreeLevel; preferredSubject: string | null; academicQualification: string | null; englishTestStatus: EnglishTestStatus; englishTestScore: string | null;
  preferredIntake: string | null; message: string | null; universityId: number | null; universityName: string | null; privacyConsent: boolean; consentAt: string; updatedAt: string;
  notes: Note[];
  history: { id: number; fromStatus: EnquiryStatus | null; toStatus: EnquiryStatus; changedByName: string | null; comment: string | null; createdAt: string }[];
  bookings: { id: number; referenceNumber: string; status: BookingStatus; preferredDate: string | null; scheduledAtUtc: string | null }[];
}

export interface BookingListItem {
  id: number; referenceNumber: string; enquiryId: number | null; fullName: string; email: string; phone: string; preferredCountry: Country; mode: ConsultationMode;
  preferredDate: string | null; preferredTimeSlot: string | null; scheduledAtUtc: string | null; status: BookingStatus; assignedToName: string | null; createdAt: string;
}
export interface BookingDetail {
  id: number; referenceNumber: string; enquiryId: number | null; enquiryReference: string | null; fullName: string; email: string; phone: string; preferredCountry: Country;
  mode: ConsultationMode; preferredDate: string | null; preferredTimeSlot: string | null; scheduledAtUtc: string | null; status: BookingStatus; assignedToUserId: string | null;
  assignedToName: string | null; cancellationReason: string | null; message: string | null; createdAt: string; updatedAt: string; notes: Note[];
}

export interface ContactListItem {
  id: number; name: string; email: string; phone: string | null; subject: string | null; preview: string; status: ContactStatus; isRead: boolean; isReplied: boolean; createdAt: string;
}
export interface ContactDetail {
  id: number; name: string; email: string; phone: string | null; subject: string | null; message: string; status: ContactStatus; isRead: boolean; isReplied: boolean;
  repliedAt: string | null; repliedBy: string | null; createdAt: string; notes: Note[];
}

export interface UniversityListItem {
  id: number; slug: string; name: string; country: Country; type: InstitutionType; city: string | null; locationText: string | null; websiteUrl: string | null;
  logo: MediaRef | null; isFeatured: boolean; courseCount: number; status: PublishStatus;
}
export interface Course {
  id: number; universityId: number; universityName: string | null; name: string; level: DegreeLevel; subject: string; duration: string | null; tuitionFee: number | null;
  currency: string | null; tuitionNote: string | null; entryRequirements: string | null; englishRequirements: string | null; applicationInfo: string | null; intakes: string | null; status: PublishStatus;
}
export interface Scholarship {
  id: number; universityId: number; name: string; descriptionHtml: string | null; amount: number | null; currency: string | null; eligibility: string | null;
  deadline: string | null; infoUrl: string | null; status: PublishStatus;
}
export interface UniversityDetail {
  id: number; slug: string; name: string; country: Country; type: InstitutionType; city: string | null; region: string | null; locationText: string | null; websiteUrl: string | null;
  descriptionHtml: string | null; tuitionInfoHtml: string | null; admissionRequirementsHtml: string | null; scholarshipSummaryHtml: string | null; logo: MediaRef | null; cover: MediaRef | null;
  isFeatured: boolean; status: PublishStatus; sortOrder: number; partnershipSource: string | null; courses: Course[]; scholarships: Scholarship[]; seo: SeoDto | null; updatedAt: string;
  logoMediaId: number | null; coverMediaId: number | null;
}

export interface DestinationSummary {
  id: number; slug: string; country: Country; name: string; tagline: string | null; summary: string | null; themeColor: string | null; hero: MediaRef | null; universityCount: number; status: PublishStatus;
}
export interface DestinationSection {
  id: number; key: string; title: string; contentHtml: string | null; sortOrder: number; isVisible: boolean; officialSourceUrl: string | null; lastVerifiedOn: string | null;
}
export interface DestinationDetail extends DestinationSummary { sections: DestinationSection[]; faqs: { id: number; question: string; answerHtml: string; sortOrder: number }[]; seo: SeoDto | null; updatedAt: string }

export interface PageListItem { id: number; slug: string; title: string; status: PublishStatus; updatedAt: string }
export interface PageSection { id: number; key: string; title: string | null; subtitle: string | null; bodyHtml: string | null; dataJson: string | null; media: MediaRef | null; sortOrder: number; isVisible: boolean }
export interface PageDetail { id: number; slug: string; title: string; summary: string | null; htmlContent: string | null; status: PublishStatus; sections: PageSection[]; seo: SeoDto | null; updatedAt: string }

export interface ServiceDto {
  id: number; slug: string; title: string; summary: string | null; descriptionHtml: string | null; icon: string | null; offerings: string[]; image: MediaRef | null; sortOrder: number; status: PublishStatus; seo: SeoDto | null;
}
export interface FaqDto { id: number; category: string; question: string; answerHtml: string; sortOrder: number; status: PublishStatus; destinationId: number | null }

export interface BlogListItem { id: number; title: string; slug: string; status: PublishStatus; publishedAt: string | null; scheduledAt: string | null; categoryName: string | null; isFeatured: boolean; updatedAt: string }
export interface BlogDetail {
  id: number; title: string; slug: string; excerpt: string | null; contentHtml: string; featuredImageId: number | null; featuredImage: MediaRef | null; categoryId: number | null; country: Country | null;
  authorName: string | null; status: PublishStatus; publishedAt: string | null; scheduledAt: string | null; isFeatured: boolean; tags: string[]; seo: SeoDto | null; updatedAt: string;
}
export interface BlogCategory { id: number; name: string; slug: string; description: string | null; postCount: number }
export interface BlogTag { id: number; name: string; slug: string; postCount: number }

export interface TestimonialDto {
  id: number; studentName: string; universityName: string | null; country: Country | null; feedback: string; image: MediaRef | null; approvalStatus: ApprovalStatus;
  approvedAt: string | null; approvedBy: string | null; isFeatured: boolean; status: PublishStatus; sortOrder: number; updatedAt: string;
}
export interface StatisticDto {
  id: number; label: string; value: string; description: string | null; sourceNote: string | null; isVerified: boolean; verifiedAt: string | null; verifiedBy: string | null; status: PublishStatus; sortOrder: number;
}

export interface MediaDto {
  id: number; url: string; thumbnailUrl: string | null; originalFileName: string; altText: string | null; contentType: string; sizeBytes: number; width: number | null; height: number | null; folder: string | null; createdAt: string;
}
export interface MediaUsage { entity: string; id: number; name: string; field: string }

export interface SettingDto { key: string; value: string | null; group: string; isPublic: boolean; description: string | null }
export interface RedirectDto { id: number; fromPath: string; toPath: string; statusCode: number; isActive: boolean }

export interface AdminUser { id: string; email: string; fullName: string; role: Role | null; isActive: boolean; createdAt: string; lastLoginAt: string | null; isLockedOut: boolean }
