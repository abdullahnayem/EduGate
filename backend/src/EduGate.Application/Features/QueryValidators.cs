using EduGate.Application.Features.Blogs;
using EduGate.Application.Features.Leads;
using EduGate.Application.Features.Universities;
using EduGate.Domain.Enums;
using FluentValidation;

namespace EduGate.Application.Features;

internal static class EnumRules
{
    public static IRuleBuilderOptions<T, TEnum?> DefinedOrNull<T, TEnum>(this IRuleBuilder<T, TEnum?> rb) where TEnum : struct, Enum =>
        rb.Must(v => v is null || Enum.IsDefined(v.Value)).WithMessage("Invalid value.");
}

public sealed class UniversityQueryValidator : AbstractValidator<UniversityQuery>
{
    public UniversityQueryValidator()
    {
        RuleFor(x => x.Country).DefinedOrNull().WithMessage("Country must be UK, Australia or Japan.");
        RuleFor(x => x.Level).DefinedOrNull(); RuleFor(x => x.Type).DefinedOrNull(); RuleFor(x => x.Status).DefinedOrNull();
        RuleFor(x => x.Search).MaximumLength(100); RuleFor(x => x.Subject).MaximumLength(120);
    }
}
public sealed class BlogQueryValidator : AbstractValidator<BlogQuery>
{
    public BlogQueryValidator() { RuleFor(x => x.Country).DefinedOrNull(); RuleFor(x => x.Status).DefinedOrNull(); RuleFor(x => x.Search).MaximumLength(100); RuleFor(x => x.Category).MaximumLength(100); RuleFor(x => x.Tag).MaximumLength(100); }
}
public sealed class EnquiryQueryValidator : AbstractValidator<EnquiryQuery>
{
    public EnquiryQueryValidator() { RuleFor(x => x.Country).DefinedOrNull(); RuleFor(x => x.Status).DefinedOrNull(); RuleFor(x => x.Level).DefinedOrNull(); RuleFor(x => x.Search).MaximumLength(100);
        RuleFor(x => x).Must(x => x.From is null || x.To is null || x.From <= x.To).WithMessage("'From' must not be after 'To'."); }
}
public sealed class BookingQueryValidator : AbstractValidator<BookingQuery>
{
    public BookingQueryValidator() { RuleFor(x => x.Country).DefinedOrNull(); RuleFor(x => x.Status).DefinedOrNull(); RuleFor(x => x.Search).MaximumLength(100); }
}
public sealed class ContactQueryValidator : AbstractValidator<ContactQuery>
{
    public ContactQueryValidator() { RuleFor(x => x.Status).DefinedOrNull(); RuleFor(x => x.Search).MaximumLength(100); }
}
public sealed class StatusRequestValidator : AbstractValidator<UpdateStatusRequest>
{
    public StatusRequestValidator() { RuleFor(x => x.Status).IsInEnum(); RuleFor(x => x.Comment).MaximumLength(1000); }
}
