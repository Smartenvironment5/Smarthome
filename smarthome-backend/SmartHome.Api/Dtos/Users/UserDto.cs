namespace SmartHome.Api.Dtos.Users;

public record UserDto(
	string Id,
	string UserName,
	string Email,
	string Role);
