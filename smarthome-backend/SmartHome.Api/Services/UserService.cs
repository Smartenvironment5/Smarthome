using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using SmartHome.Api.Abstractions;
using SmartHome.Api.Dtos.Users;
using SmartHome.Api.Models;

namespace SmartHome.Api.Services;

public class UserService(UserManager<User> userManager) : IUserService
{
	public async Task<List<UserListDto>> GetAllAsync()
	{
		var users = await userManager.Users.OrderBy(u => u.UserName).ToListAsync();
		var list = new List<UserListDto>();
		foreach (var user in users)
		{
			var roles = await userManager.GetRolesAsync(user);
			list.Add(new UserListDto(user.Id, user.UserName!, user.Email!, roles.FirstOrDefault() ?? ""));
		}
		return list;
	}

	public async Task<ChangeRoleResult> ChangeRoleAsync(string userId, string role)
	{
		if (!AppRoles.All.Contains(role))
		{
			return ChangeRoleResult.InvalidRole;
		}

		var user = await userManager.FindByIdAsync(userId);
		if (user is null)
		{
			return ChangeRoleResult.NotFound;
		}

		var currentRoles = await userManager.GetRolesAsync(user);

		// De laatste admin mag zijn adminrol niet kwijtraken, anders kan niemand meer beheren.
		if (currentRoles.Contains(AppRoles.Admin) && role != AppRoles.Admin)
		{
			var admins = await userManager.GetUsersInRoleAsync(AppRoles.Admin);
			if (admins.Count <= 1)
			{
				return ChangeRoleResult.LastAdmin;
			}
		}

		await userManager.RemoveFromRolesAsync(user, currentRoles);
		await userManager.AddToRoleAsync(user, role);

		// Oude cookie van deze gebruiker ongeldig maken, zodat de nieuwe rol bij de volgende check geldt.
		await userManager.UpdateSecurityStampAsync(user);
		return ChangeRoleResult.Ok;
	}
}
