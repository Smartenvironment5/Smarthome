namespace SmartHome.Api.Validation;

using System.ComponentModel.DataAnnotations;

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class HttpUrlAttribute : ValidationAttribute
{
	public HttpUrlAttribute() : base("The {0} field must be a valid http or https URL.") { }

	public override bool IsValid(object? value)
	{
		if (value is null) return true;
		if (value is not string s) return false;
		if (s.Length == 0) return true;

		return Uri.TryCreate(s, UriKind.Absolute, out var uri)
		       && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
		       && !string.IsNullOrEmpty(uri.Host);
	}
}
