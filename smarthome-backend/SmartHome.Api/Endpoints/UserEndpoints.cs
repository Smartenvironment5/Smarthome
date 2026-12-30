using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;

using SmartHome.Api.Abstractions;
using SmartHome.Api.Dtos.Profile;
using SmartHome.Api.Dtos.Room;
using SmartHome.Api.Dtos.Users;
using SmartHome.Api.Models;

namespace SmartHome.Api.Endpoints;

public static class UserEndpoints
{
	public static void MapUserEndpoints(this IEndpointRouteBuilder app)
	{
		// Alleen een admin mag deze routes gebruiken: gebruikers zien, aanpassen, rollen wijzigen en verwijderen.
		var group = app.MapGroup("/users")
			.WithTags("Users")
			.RequireAuthorization(new AuthorizeAttribute { Roles = AppRoles.Admin });

		group.MapGet("/", async (IUserService service) =>
			TypedResults.Ok(await service.GetAllAsync()));

		group.MapPatch("/{id}/role", async Task<Results<NoContent, NotFound, ValidationProblem>> (
			string id, ChangeRoleDto dto, IUserService service) =>
		{
			return await service.ChangeRoleAsync(id, dto.Role, dto.ParentId) switch
			{
				ChangeRoleResult.Ok => TypedResults.NoContent(),
				ChangeRoleResult.NotFound => TypedResults.NotFound(),
				ChangeRoleResult.InvalidRole => Fout("Kies een geldige rol."),
				ChangeRoleResult.LastAdmin => Fout("Je kunt de laatste administrator geen andere rol geven."),
				ChangeRoleResult.ParentRequired => Fout("Een kind moet gekoppeld zijn aan een ouder."),
				ChangeRoleResult.InvalidParent => Fout("De gekozen gebruiker is geen geldige ouder."),
				ChangeRoleResult.HasLinkedChildren => Fout("Deze ouder heeft nog gekoppelde kinderen. Koppel die eerst aan een andere ouder."),
				_ => Fout("Rol aanpassen is mislukt.")
			};
		});

		// Gegevens van één gebruiker bekijken, met zijn kamers/API's (zonder wachtwoord)
		group.MapGet("/{id}", async Task<Results<Ok<UserDetailsDto>, NotFound>> (string id, IUserService service) =>
			await service.GetDetailsAsync(id) is { } user
				? TypedResults.Ok(user)
				: TypedResults.NotFound());

		// Persoonsgegevens van een andere gebruiker aanpassen (zelfde velden als het eigen profiel)
		group.MapPut("/{id}", async Task<Results<Ok<UserDetailsDto>, NotFound, ValidationProblem>> (
			string id, ProfileUpdateDto dto, IUserService service) =>
		{
			var result = await service.UpdateAsync(id, dto);
			if (result is null)
			{
				return TypedResults.NotFound();
			}

			return result.Succeeded ? TypedResults.Ok(result.User!) : Fout("gegevens", result.Errors);
		});

		// API-koppeling (kamer) van een andere gebruiker aanpassen
		group.MapPut("/{id}/rooms/{roomId:int}", async Task<Results<Ok<RoomResponse>, NotFound, ValidationProblem>> (
			string id, int roomId, RoomUpdateDto dto, IRoomService roomService, CancellationToken ct) =>
		{
			if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.ApiLink))
			{
				return Fout("kamer", ["Vul een naam en een API-link in."]);
			}

			// RoomService zoekt de kamer alleen bij deze gebruiker, dus geen kamer van iemand anders
			return await roomService.UpdateAsync(roomId, dto, id, ct) is { } room
				? TypedResults.Ok(room)
				: TypedResults.NotFound();
		});

		// Account verwijderen. De kamers en API-koppelingen gaan mee (cascade delete).
		group.MapDelete("/{id}", async Task<Results<NoContent, NotFound, ValidationProblem>> (
			string id, ClaimsPrincipal principal, IUserService service) =>
		{
			return await service.DeleteAsync(id, principal.GetUserId()) switch
			{
				DeleteUserResult.Ok => TypedResults.NoContent(),
				DeleteUserResult.NotFound => TypedResults.NotFound(),
				DeleteUserResult.HasLinkedChildren => Fout("account", ["Deze ouder heeft nog gekoppelde kinderen. Koppel of verwijder die eerst."]),
				_ => Fout("account", ["Je kunt je eigen account niet verwijderen."])
			};
		});
	}

	private static ValidationProblem Fout(string message) =>
		TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["rol"] = [message] });

	// 400 met meerdere foutmeldingen onder één veldnaam
	private static ValidationProblem Fout(string veld, IEnumerable<string> messages) =>
		TypedResults.ValidationProblem(new Dictionary<string, string[]> { [veld] = messages.ToArray() });
}