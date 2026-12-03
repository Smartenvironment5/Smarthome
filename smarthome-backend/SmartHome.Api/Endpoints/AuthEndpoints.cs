using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;

using SmartHome.Api.Dtos.Auth;
using SmartHome.Api.Abstractions;
using SmartHome.Api.Models;

namespace SmartHome.Api.Endpoints;

public static class AuthEndpoints
{
	public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
	{
		var group = app.MapGroup("/api/auth").WithTags("Auth");

		group.MapPost("/register", async (RegisterDto dto, IAuthService service) =>
		{
			var result = await service.RegisterAsync(dto);
			return result.Succeeded
				? Results.Ok(result.User)
				: Results.ValidationProblem(new Dictionary<string, string[]>
				{
					["registratie"] = result.Errors.ToArray()
				});
		})
		.RequireAuthorization(new AuthorizeAttribute { Roles = AppRoles.Admin });

		group.MapPost("/login", async (LoginDto dto, IAuthService service) =>
			await service.LoginAsync(dto) is { } user
				? Results.Ok(user)
				: Results.Unauthorized());

		group.MapPost("/logout", async (IAuthService service) =>
		{
			await service.LogoutAsync();
			return Results.NoContent();
		}).RequireAuthorization();

		// Handig voor de latere SPA: wie ben ik en welke rollen heb ik?
		group.MapGet("/me", (ClaimsPrincipal principal, IAuthService service) =>
			Results.Ok(service.GetUserInfo(principal))).RequireAuthorization();
	}
}
