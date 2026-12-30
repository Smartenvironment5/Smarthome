namespace SmartHome.Api.Dtos.Users;

public record ChangeRoleDto(string Role, string? ParentId = null);