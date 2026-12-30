namespace SmartHome.Api.Dtos.Users;

public record UserListDto(
	string Id,
	string UserName,
	string Email,
	string Role,
	string? ParentId = null,
	string? ParentUserName = null);