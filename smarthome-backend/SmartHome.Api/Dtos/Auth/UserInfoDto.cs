namespace SmartHome.Api.Dtos.Auth;

public record UserInfoDto(
	string Email,
	List<string> Roles);