using Microsoft.AspNetCore.Identity;

using SmartHome.Api.Models;

namespace SmartHome.Api.Data;

// Alleen voor lokaal testen: maakt de eerste admin aan uit user-secrets (Admin:Email en Admin:Password).
// Zonder die secrets of als de admin al bestaat, gebeurt er niets.
public class AdminSeeder
{
	public static async Task SeedAdminAsync(UserManager<User> userManager, IConfiguration config)
	{
		var email = config["Admin:Email"];
		var password = config["Admin:Password"];
		if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password)) return;
		if (await userManager.FindByEmailAsync(email) is not null) return;

		var admin = new User
		{
			UserName = "admin",
			Email = email,
			BirthDate = new DateOnly(2000, 1, 1),
			Address = "-"
		};

		var result = await userManager.CreateAsync(admin, password);
		if (!result.Succeeded)
		{
			throw new InvalidOperationException(
				"Admin aanmaken mislukt: " + string.Join(" ", result.Errors.Select(e => e.Description)));
		}

		await userManager.AddToRoleAsync(admin, AppRoles.Admin);
	}
}
