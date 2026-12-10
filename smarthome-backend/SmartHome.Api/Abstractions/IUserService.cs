using SmartHome.Api.Dtos.Users;

namespace SmartHome.Api.Abstractions;

public enum ChangeRoleResult
{
	Ok,
	NotFound,
	InvalidRole,
	LastAdmin
}

public interface IUserService
{
	Task<List<UserListDto>> GetAllAsync();
	Task<ChangeRoleResult> ChangeRoleAsync(string userId, string role);
}
