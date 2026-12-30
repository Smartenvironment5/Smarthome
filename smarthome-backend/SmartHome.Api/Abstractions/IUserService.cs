using SmartHome.Api.Dtos.Profile;
using SmartHome.Api.Dtos.Users;

namespace SmartHome.Api.Abstractions;

public enum ChangeRoleResult
{
	Ok,
	NotFound,
	InvalidRole,
	LastAdmin,
	ParentRequired,
	InvalidParent,
	HasLinkedChildren
}

public enum DeleteUserResult
{
	Ok,
	NotFound,
	OwnAccount,
	HasLinkedChildren
}

public interface IUserService
{
	Task<List<UserListDto>> GetAllAsync();
	Task<ChangeRoleResult> ChangeRoleAsync(string userId, string role, string? parentId = null);
	Task<UserDetailsDto?> GetDetailsAsync(string userId);
	Task<UpdateUserResult?> UpdateAsync(string userId, ProfileUpdateDto dto);
	Task<DeleteUserResult> DeleteAsync(string userId, string currentUserId);
}