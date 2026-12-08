namespace SmartHome.Api.Dtos.Auth;

public record RegisterDto(
	string Username,
	string Email,
	string Password,
	DateOnly BirthDate,
	string PhoneNumber,
	string Address,
	string? Role = null);