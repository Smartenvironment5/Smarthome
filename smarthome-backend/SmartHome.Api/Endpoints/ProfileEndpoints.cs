using System.Security.Claims;

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using SmartHome.Api.Data;
using SmartHome.Api.Dtos.Profile;
using SmartHome.Api.Models;

namespace SmartHome.Api.Endpoints;

// Profiel van de ingelogde gebruiker
public static class ProfileEndpoints
{
	public static void MapProfileEndpoints(this IEndpointRouteBuilder app)
	{
		// Geen id in de url: de gebruiker komt altijd uit het inlog-cookie.
		// Zo kan iemand alleen zijn eigen gegevens opvragen, nooit die van een ander.
		app.MapGet("/profile", async (ClaimsPrincipal principal, UserManager<User> userManager, AppDbContext db) =>
		{
			var user = await userManager.GetUserAsync(principal);
			if (user is null) return Results.Unauthorized();

			var roles = await userManager.GetRolesAsync(user);

			// Alleen de API-koppelingen (kamers) van deze gebruiker
			var apiLinks = await db.Rooms
				.Where(r => r.UserId == user.Id && r.ApiLink != null)
				.Select(r => r.ApiLink!)
				.ToListAsync();

			return Results.Ok(new ProfileDto(
				user.UserName ?? "",
				user.Email ?? "",
				user.PhoneNumber,
				user.BirthDate,
				user.Address,
				roles.ToList(),
				apiLinks));
		})
		.RequireAuthorization()
		.WithTags("Profile");
	}
}
