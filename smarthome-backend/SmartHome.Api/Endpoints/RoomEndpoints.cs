using System.Security.Claims;

using SmartHome.Api.Dtos.Room;
using SmartHome.Api.Abstractions;

namespace SmartHome.Api.Endpoints;

public static class RoomEndpoints
{
	public static void MapRoomEndpoints(this IEndpointRouteBuilder app)
	{
		var group = app.MapGroup("/api/rooms").WithTags("Rooms");
		
		group.MapGet("/list", async (ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
			await roomService.GetAllAsync(principal.GetUserId(), ct)).RequireAuthorization();

		group.MapGet("/{id:int}", async (int id, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
			await roomService.GetByIdAsync(id, principal.GetUserId(), ct) is { } room
				? Results.Ok(room)
				: Results.NotFound()).RequireAuthorization();

		group.MapPost("/",
			async (RoomCreateDto createDto, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
				await roomService.CreateAsync(createDto, principal.GetUserId(), ct)).RequireAuthorization();
		
		group.MapPut("/{id:int}", async (int id, RoomUpdateDto dto, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
			await roomService.UpdateAsync(id, dto, principal.GetUserId(), ct) is { } room
				? Results.Ok(room)
				: Results.NotFound());
		
		group.MapDelete("/{id:int}", async (int id, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
			await roomService.DeleteAsync(id, principal.GetUserId(), ct) ? Results.Ok() : Results.NotFound()).RequireAuthorization();
	}
}