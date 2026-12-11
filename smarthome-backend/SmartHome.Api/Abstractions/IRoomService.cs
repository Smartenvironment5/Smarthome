using System.Security.Claims;

using SmartHome.Api.Dtos.Room;

namespace SmartHome.Api.Abstractions;

public interface IRoomService
{
	public Task<List<RoomResponse>> GetAllAsync(string userId, CancellationToken ct);
	
	public Task<RoomResponse?> GetByIdAsync(int id, string userId, CancellationToken ct);
	
	public Task<RoomResponse> CreateAsync(RoomCreateDto createDto, string userId, CancellationToken ct);
	
	public Task<RoomResponse?> UpdateAsync(int id, RoomUpdateDto updateDto, string userId, CancellationToken ct);
	
	public Task<bool> DeleteAsync(int id, string userId, CancellationToken ct);
}