using System.Security.Claims;

namespace SmartHome.Api;

public static class ClaimsPrincipalExtension
{
	// Extension method to get user id
	public static string GetUserId(this ClaimsPrincipal user) =>
		user.FindFirstValue(ClaimTypes.NameIdentifier)
		?? throw new InvalidOperationException("User ID claim missing.");
}