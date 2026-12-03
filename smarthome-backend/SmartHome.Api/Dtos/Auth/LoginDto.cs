namespace SmartHome.Api.Dtos.Auth;

public record LoginDto(
	string Email,
	string Password);