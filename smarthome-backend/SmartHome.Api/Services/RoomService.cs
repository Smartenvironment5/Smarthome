using Microsoft.EntityFrameworkCore;

using SmartHome.Api.Abstractions;
using SmartHome.Api.Data;
using SmartHome.Api.Dtos.Room;
using SmartHome.Api.Models;

namespace SmartHome.Api.Services;

public class RoomService(AppDbContext db) : IRoomService
{
	// Heeft deze gebruiker een gekoppelde ouder (rol Kind), toon dan automatisch de kamers van de ouder.
	private async Task<string> ResolveRoomOwnerIdAsync(string userId, CancellationToken ct)
	{
		var parentId = await db.Users
			.Where(u => u.Id == userId)
			.Select(u => u.ParentId)
			.FirstOrDefaultAsync(ct);

		return parentId ?? userId;
	}

	public async Task<List<RoomResponse>> GetAllAsync(string userId, CancellationToken ct)
	{
		var ownerId = await ResolveRoomOwnerIdAsync(userId, ct);

		return await db.Rooms
			.Where(r => r.UserId == ownerId)
			.Select(r => new RoomResponse(r.Id, r.Name, r.ApiLink))
			.ToListAsync(ct);
	}

	public async Task<RoomResponse?> GetByIdAsync(int id, string userId, CancellationToken ct)
	{
		var ownerId = await ResolveRoomOwnerIdAsync(userId, ct);

		return await db.Rooms
			.Where(r => r.Id == id && r.UserId == ownerId)
			.Select(r => new RoomResponse(r.Id, r.Name, r.ApiLink))
			.FirstOrDefaultAsync(ct);
	}

	public async Task<RoomResponse> CreateAsync(RoomCreateDto createDto, string userId, CancellationToken ct)
	{
		var room = new Room { Name = createDto.Name, ApiLink = createDto.ApiLink, UserId = userId, };

		db.Rooms.Add(room);
		await db.SaveChangesAsync(ct);

		return new RoomResponse(room.Id, room.Name, room.ApiLink);
	}

	public async Task<RoomResponse?> UpdateAsync(int id, RoomUpdateDto updateDto, string userId, CancellationToken ct)
	{
		var room = await db.Rooms
			.FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId, ct);
		if (room == null) return null;

		room.Name = updateDto.Name;
		room.ApiLink = updateDto.ApiLink;

		await db.SaveChangesAsync(ct);
		return new RoomResponse(room.Id, room.Name, room.ApiLink);
	}

	public async Task<bool> DeleteAsync(int id, string userId, CancellationToken ct) =>
		await db.Rooms
			.Where(r => r.Id == id && r.UserId == userId)
			.ExecuteDeleteAsync(ct) > 0;
}