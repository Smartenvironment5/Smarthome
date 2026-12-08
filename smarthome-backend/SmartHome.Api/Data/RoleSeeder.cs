using Microsoft.AspNetCore.Identity;

using SmartHome.Api.Models;

namespace SmartHome.Api.Data;

public class RoleSeeder
{
	public static async Task SeedRolesAsync(RoleManager<IdentityRole> roleManager)
	{
		foreach (string role in AppRoles.All)
		{
			if (!await roleManager.RoleExistsAsync(role))
			{
				await roleManager.CreateAsync(new IdentityRole(role));
			}
		}
	}

	public static async Task SeedAdminAsync(UserManager<User> userManager)
	{
		const string adminEmail = "admin@smarthome.nl";
		if (await userManager.FindByEmailAsync(adminEmail) is not null)
		{
			return;
		}

		var admin = new User
		{
			UserName = "admin",
			Email = adminEmail,
			EmailConfirmed = true,
			PhoneNumber = "0612345678",
			BirthDate = new DateOnly(1990, 1, 1),
			Address = "Hoofdstraat 1, Den Haag"
		};

		var result = await userManager.CreateAsync(admin, "Admin123!");
		if (result.Succeeded)
		{
			await userManager.AddToRoleAsync(admin, AppRoles.Admin);
		}
	}
}