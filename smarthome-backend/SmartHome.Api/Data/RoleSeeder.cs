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
}