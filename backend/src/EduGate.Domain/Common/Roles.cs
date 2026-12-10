namespace EduGate.Domain.Common;

public static class Roles
{
    public const string SuperAdmin = "SuperAdmin";
    public const string Admin = "Admin";
    public const string ContentEditor = "ContentEditor";
    public const string Counselor = "Counselor";
    public static readonly string[] All = [SuperAdmin, Admin, ContentEditor, Counselor];
}

public static class Policies
{
    public const string ManageContent = "ManageContent";       // SuperAdmin, Admin, ContentEditor
    public const string ManageLeads = "ManageLeads";           // SuperAdmin, Admin, Counselor
    public const string ManageSettings = "ManageSettings";     // SuperAdmin, Admin
    public const string ManageUsers = "ManageUsers";           // SuperAdmin
    public const string AnyStaff = "AnyStaff";                 // any admin-area role
}
