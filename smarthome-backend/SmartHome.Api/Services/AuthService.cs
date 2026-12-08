using System.Security.Claims;

using Microsoft.AspNetCore.Identity;

using SmartHome.Api.Abstractions;
using SmartHome.Api.Dtos.Auth;
using SmartHome.Api.Models;

namespace SmartHome.Api.Services;

public class AuthService(
    UserManager<User> userManager,
    SignInManager<User> signInManager) : IAuthService
{
	public async Task<RegisterResult> RegisterAsync(RegisterDto dto)
	{
		if (string.IsNullOrWhiteSpace(dto.Username) ||
		    string.IsNullOrWhiteSpace(dto.Email) ||
		    string.IsNullOrWhiteSpace(dto.Password) ||
		    string.IsNullOrWhiteSpace(dto.PhoneNumber) ||
		    string.IsNullOrWhiteSpace(dto.Address))
		{
			return RegisterResult.Failure(["Alle velden zijn verplicht."]);
		}

		var today = DateOnly.FromDateTime(DateTime.Today);
		if (dto.BirthDate == default || dto.BirthDate > today)
		{
			return RegisterResult.Failure(["Vul een geldige geboortedatum in."]);
		}

		var assignedRole = AppRoles.All.FirstOrDefault(
			r => r.Equals(dto.Role?.Trim(), StringComparison.OrdinalIgnoreCase))
			?? AppRoles.Parent;

		var user = new User
		{
			UserName = dto.Username.Trim(),
			Email = dto.Email.Trim(),
			PhoneNumber = dto.PhoneNumber.Trim(),
			BirthDate = dto.BirthDate,
			Address = dto.Address.Trim()
		};

		var createResult = await userManager.CreateAsync(user, dto.Password);
		if (!createResult.Succeeded)
		{
			return RegisterResult.Failure(createResult.Errors.Select(e => e.Description));
		}

		var roleResult = await userManager.AddToRoleAsync(user, assignedRole);
		if (!roleResult.Succeeded)
		{
			await userManager.DeleteAsync(user);
			return RegisterResult.Failure(roleResult.Errors.Select(e => e.Description));
		}

		return RegisterResult.Success(new UserInfoDto(user.Email!, [assignedRole]));
	}

    public async Task<UserInfoDto?> LoginAsync(LoginDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
        {
            return null;
        }

        var user = await userManager.FindByEmailAsync(dto.Email);
        if (user is null)
        {
            return null;
        }

        var result = await signInManager.PasswordSignInAsync(
            user, dto.Password, isPersistent: false, lockoutOnFailure: true);
        if (!result.Succeeded)
        {
            return null;
        }

        var roles = await userManager.GetRolesAsync(user);
        return new UserInfoDto(user.Email!, roles.ToList());
    }

    public Task LogoutAsync() => signInManager.SignOutAsync();

    public UserInfoDto GetUserInfo(ClaimsPrincipal principal) =>
        new(
            principal.FindFirstValue(ClaimTypes.Email) ?? principal.Identity?.Name ?? string.Empty,
            principal.FindAll(ClaimTypes.Role).Select(c => c.Value).ToList());
}