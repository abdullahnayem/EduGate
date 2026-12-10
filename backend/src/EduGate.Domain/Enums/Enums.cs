namespace EduGate.Domain.Enums;

/// <summary>The ONLY destination countries EduGate serves. Adding a value here is a deliberate business change.</summary>
public enum DestinationCountry { UK = 1, Australia = 2, Japan = 3 }

public enum PublishStatus { Draft = 0, Published = 1, Archived = 2 }

public enum DegreeLevel { Foundation = 1, Undergraduate = 2, Postgraduate = 3, Doctorate = 4, Diploma = 5, LanguageCourse = 6 }

public enum InstitutionType { University = 1, JapaneseLanguageSchool = 2, College = 3 }

public enum ApprovalStatus { Pending = 0, Approved = 1, Rejected = 2 }

public enum EnquiryStatus { New = 0, Contacted = 1, FollowUpRequired = 2, Qualified = 3, ApplicationStarted = 4, Converted = 5, Closed = 6, Rejected = 7 }

public enum BookingStatus { Requested = 0, Confirmed = 1, Rescheduled = 2, Completed = 3, Cancelled = 4, NoShow = 5 }

public enum ConsultationMode { Online = 0, Phone = 1, Office = 2 }

public enum EnglishTestStatus { NotTaken = 0, Planning = 1, Booked = 2, Completed = 3, Exempt = 4 }

public enum ContactMessageStatus { New = 0, Read = 1, Replied = 2, Archived = 3 }

/// <summary>"AcceptedBySmtp" means the SMTP server accepted the message — it does NOT prove inbox delivery.</summary>
public enum EmailStatus { Pending = 0, AcceptedBySmtp = 1, Failed = 2, Skipped = 3 }
