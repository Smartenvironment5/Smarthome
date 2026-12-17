using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;

using SmartHome.Api.Abstractions;
using SmartHome.Api.Dtos.Users;
using SmartHome.Api.Models;

namespace SmartHome.Api.Endpoints;

public static class UserEndpoints
{
	public static void MapUserEndpoints(this IEndpointRouteBuilder app)
	{
		// Alleen een admin mag gebruikers zien en rollen aanpassen (US-17).
		var group = app.MapGroup("/users")
			.WithTags("Users")
			.RequireAuthorization(new AuthorizeAttribute { Roles = AppRoles.Admin });

		group.MapGet("/", async (IUserService service) =>
			TypedResults.Ok(await service.GetAllAsync()));

		group.MapPatch("/{id}/role", async Task<Results<NoContent, NotFound, ValidationProblem>> (
			string id, ChangeRoleDto dto, IUserService service) =>
		{
			return await service.ChangeRoleAsync(id, dto.Role) switch
			{
				ChangeRoleResult.Ok => TypedResults.NoContent(),
				ChangeRoleResult.NotFound => TypedResults.NotFound(),
				ChangeRoleResult.InvalidRole => Fout("Kies een geldige rol."),
				_ => Fout("Je kunt de laatste administrator geen andere rol geven.")
			};
		});
	}

	private static ValidationProblem Fout(string message) =>
		TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["rol"] = [message] });
}
