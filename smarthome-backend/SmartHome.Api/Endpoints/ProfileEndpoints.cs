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

			return Results.Ok(await MaakProfiel(user, userManager, db));
		})
		.RequireAuthorization()
		.WithTags("Profile");

		// Eigen gegevens aanpassen. Ook hier geen id in de url: je past altijd je eigen account aan.
		app.MapPut("/profile", async (ProfileUpdateDto dto, ClaimsPrincipal principal,
			UserManager<User> userManager, SignInManager<User> signInManager, AppDbContext db) =>
		{
			var user = await userManager.GetUserAsync(principal);
			if (user is null) return Results.Unauthorized();

			// Verplichte velden: de frontend controleert dit ook, maar de backend moet het zeker weten
			var fouten = new List<string>();
			if (string.IsNullOrWhiteSpace(dto.UserName)) fouten.Add("Vul een gebruikersnaam in.");
			if (string.IsNullOrWhiteSpace(dto.Email)) fouten.Add("Vul een e-mailadres in.");
			if (string.IsNullOrWhiteSpace(dto.PhoneNumber)) fouten.Add("Vul een telefoonnummer in.");
			if (string.IsNullOrWhiteSpace(dto.Address)) fouten.Add("Vul een adres in.");
			if (dto.BirthDate == default || dto.BirthDate > DateOnly.FromDateTime(DateTime.Today))
				fouten.Add("Vul een geldige geboortedatum in.");
			if (fouten.Count > 0) return Fout(fouten);

			user.UserName = dto.UserName.Trim();
			user.Email = dto.Email.Trim();
			user.PhoneNumber = dto.PhoneNumber.Trim();
			user.BirthDate = dto.BirthDate;
			user.Address = dto.Address.Trim();

			// UpdateAsync controleert ook of e-mail en gebruikersnaam geldig en nog vrij zijn
			var result = await userManager.UpdateAsync(user);
			if (!result.Succeeded) return Fout(result.Errors.Select(Vertaal));

			// Inlog-cookie vernieuwen, zodat daar ook het nieuwe e-mailadres in staat
			await signInManager.RefreshSignInAsync(user);

			return Results.Ok(await MaakProfiel(user, userManager, db));
		})
		.RequireAuthorization()
		.WithTags("Profile");
	}

	// Het profiel zoals de frontend het krijgt (geen wachtwoord of andere gevoelige velden)
	private static async Task<ProfileDto> MaakProfiel(User user, UserManager<User> userManager, AppDbContext db)
	{
		var roles = await userManager.GetRolesAsync(user);

		// Een kind ziet automatisch de API-koppelingen (kamers) van zijn gekoppelde ouder
		var ownerId = roles.Contains(AppRoles.Child) && user.ParentId is not null
			? user.ParentId
			: user.Id;

		var apiLinks = await db.Rooms
			.Where(r => r.UserId == ownerId && r.ApiLink != null)
			.Select(r => r.ApiLink!)
			.ToListAsync();

		return new ProfileDto(
			user.UserName ?? "",
			user.Email ?? "",
			user.PhoneNumber,
			user.BirthDate,
			user.Address,
			roles.ToList(),
			apiLinks);
	}

	// 400 met de foutmeldingen, in dezelfde vorm als bij registreren
	private static IResult Fout(IEnumerable<string> fouten) =>
		Results.ValidationProblem(new Dictionary<string, string[]> { ["profiel"] = fouten.ToArray() });

	// Meldingen van Identity in het Nederlands
	private static string Vertaal(IdentityError e) => e.Code switch
	{
		"DuplicateEmail" => "Dit e-mailadres wordt al gebruikt.",
		"DuplicateUserName" => "Deze gebruikersnaam is al in gebruik.",
		"InvalidEmail" => "Vul een geldig e-mailadres in.",
		"InvalidUserName" => "De gebruikersnaam mag alleen letters en cijfers bevatten.",
		_ => e.Description
	};
}