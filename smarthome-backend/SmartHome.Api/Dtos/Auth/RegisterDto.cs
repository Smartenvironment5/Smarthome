using SmartHome.Api.Models;

namespace SmartHome.Api.Dtos.Auth;

// Role is optioneel: zonder rol wordt het een Parent (zoals eerst).

public record RegisterDto(
	string Username,
	string Email,
	string Password,
	DateOnly BirthDate,
	string PhoneNumber,
	string Address,
	string Role = AppRoles.Parent,
	string? ParentId = null
	);