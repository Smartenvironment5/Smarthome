using System.Security.Claims;

using SmartHome.Api.Dtos.Auth;

namespace SmartHome.Api.Abstractions;

public interface IAuthService
{
	Task<RegisterResult> RegisterAsync(RegisterDto authDto);
	Task<UserInfoDto?> LoginAsync(LoginDto loginDto);
	Task LogoutAsync();
	UserInfoDto GetUserInfo(ClaimsPrincipal user);
}