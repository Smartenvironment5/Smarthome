using Microsoft.EntityFrameworkCore;

using SmartHome.Api.Abstractions;
using SmartHome.Api.Data;
using SmartHome.Api.Dtos.Room;
using SmartHome.Api.Models;

namespace SmartHome.Api.Services;

public class RoomService(AppDbContext db) : IRoomService
{
	public Task<List<RoomResponse>> GetAllAsync(string userId, CancellationToken ct) =>
		db.Rooms
			.Where(r => r.UserId == userId)
			.Select(r => new RoomResponse(r.Id, r.Name, r.ApiLink))
			.ToListAsync(ct);

	public Task<RoomResponse?> GetByIdAsync(int id, string userId, CancellationToken ct) =>
		db.Rooms
			.Where(r => r.Id == id && r.UserId == userId)
			.Select(r => new RoomResponse(r.Id, r.Name, r.ApiLink))
			.FirstOrDefaultAsync(ct);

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
		
		room.Name = updateDto.Name ?? room.Name;
		room.ApiLink = updateDto.ApiLink ??  room.ApiLink;
		
		await db.SaveChangesAsync(ct);
		return new RoomResponse(room.Id, room.Name, room.ApiLink);
	}

	public async Task<bool> DeleteAsync(int id, string userId, CancellationToken ct) =>
		await db.Rooms
			.Where(r => r.Id == id && r.UserId == userId)
			.ExecuteDeleteAsync(ct) > 0;
}