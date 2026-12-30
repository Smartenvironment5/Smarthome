using SmartHome.Api.Dtos.Profile;
using SmartHome.Api.Dtos.Users;

namespace SmartHome.Api.Abstractions;

public enum ChangeRoleResult
{
	Ok,
	NotFound,
	InvalidRole,
	LastAdmin
}

public enum DeleteUserResult
{
	Ok,
	NotFound,
	OwnAccount
}

public interface IUserService
{
	Task<List<UserListDto>> GetAllAsync();
	Task<ChangeRoleResult> ChangeRoleAsync(string userId, string role);
	Task<UserDetailsDto?> GetDetailsAsync(string userId);
	Task<UpdateUserResult?> UpdateAsync(string userId, ProfileUpdateDto dto);
	Task<DeleteUserResult> DeleteAsync(string userId, string currentUserId);
}
