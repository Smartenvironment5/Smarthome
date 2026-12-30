using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using SmartHome.Api.Abstractions;
using SmartHome.Api.Dtos.Profile;
using SmartHome.Api.Dtos.Room;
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

	public async Task<UserDetailsDto?> GetDetailsAsync(string userId)
	{
		var user = await ZoekMetKamersAsync(userId);
		return user is null ? null : await MaakDetailsAsync(user);
	}

	public async Task<UpdateUserResult?> UpdateAsync(string userId, ProfileUpdateDto dto)
	{
		// Zelfde controles als bij het eigen profiel (PUT /profile)
		var fouten = new List<string>();
		if (string.IsNullOrWhiteSpace(dto.UserName)) fouten.Add("Vul een gebruikersnaam in.");
		if (string.IsNullOrWhiteSpace(dto.Email)) fouten.Add("Vul een e-mailadres in.");
		if (string.IsNullOrWhiteSpace(dto.PhoneNumber)) fouten.Add("Vul een telefoonnummer in.");
		if (string.IsNullOrWhiteSpace(dto.Address)) fouten.Add("Vul een adres in.");
		if (dto.BirthDate == default || dto.BirthDate > DateOnly.FromDateTime(DateTime.Today))
			fouten.Add("Vul een geldige geboortedatum in.");
		if (fouten.Count > 0)
		{
			return UpdateUserResult.Failure(fouten);
		}

		var user = await ZoekMetKamersAsync(userId);
		if (user is null)
		{
			return null;
		}

		user.UserName = dto.UserName.Trim();
		user.Email = dto.Email.Trim();
		user.PhoneNumber = dto.PhoneNumber.Trim();
		user.BirthDate = dto.BirthDate;
		user.Address = dto.Address.Trim();

		// UpdateAsync controleert ook of e-mail en gebruikersnaam geldig en nog vrij zijn
		var result = await userManager.UpdateAsync(user);
		if (!result.Succeeded)
		{
			return UpdateUserResult.Failure(result.Errors.Select(Vertaal));
		}

		return UpdateUserResult.Success(await MaakDetailsAsync(user));
	}

	public async Task<DeleteUserResult> DeleteAsync(string userId, string currentUserId)
	{
		// Een admin kan zichzelf niet verwijderen. Zo blijft er ook altijd minimaal één admin over.
		if (userId == currentUserId)
		{
			return DeleteUserResult.OwnAccount;
		}

		var user = await userManager.FindByIdAsync(userId);
		if (user is null)
		{
			return DeleteUserResult.NotFound;
		}

		// De kamers (API-koppelingen) van deze gebruiker verwijdert de database zelf mee (cascade delete).
		await userManager.DeleteAsync(user);
		return DeleteUserResult.Ok;
	}

	// Gebruiker ophalen samen met zijn kamers (de API-koppelingen)
	private Task<User?> ZoekMetKamersAsync(string userId) =>
		userManager.Users
			.Include(u => u.Rooms)
			.FirstOrDefaultAsync(u => u.Id == userId);

	// Wat de admin te zien krijgt. Het wachtwoord zit hier bewust niet bij.
	private async Task<UserDetailsDto> MaakDetailsAsync(User user)
	{
		var roles = await userManager.GetRolesAsync(user);
		var rooms = user.Rooms
			.Select(r => new RoomResponse(r.Id, r.Name, r.ApiLink))
			.ToList();

		return new UserDetailsDto(
			user.Id,
			user.UserName ?? "",
			user.Email ?? "",
			user.PhoneNumber,
			user.BirthDate,
			user.Address,
			roles.FirstOrDefault() ?? "",
			rooms);
	}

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
