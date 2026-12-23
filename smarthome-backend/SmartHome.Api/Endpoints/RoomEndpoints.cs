using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;

using SmartHome.Api.Dtos.Room;
using SmartHome.Api.Abstractions;
using SmartHome.Api.Models;

namespace SmartHome.Api.Endpoints;

public static class RoomEndpoints
{
	public static void MapRoomEndpoints(this IEndpointRouteBuilder app)
	{
		var group = app.MapGroup("/rooms").WithTags("Rooms").RequireAuthorization();

		group.MapGet("/list", async (ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
			await roomService.GetAllAsync(principal.GetUserId(), ct));

		group.MapGet("/{id:int}",
			async (int id, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
				await roomService.GetByIdAsync(id, principal.GetUserId(), ct) is { } room
					? Results.Ok(room)
					: Results.NotFound());

		group.MapPost("/",
			async (RoomCreateDto createDto, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
				await roomService.CreateAsync(createDto, principal.GetUserId(), ct))
			.RequireAuthorization(new AuthorizeAttribute { Roles = $"{AppRoles.Parent},{AppRoles.Admin}" });
		
		group.MapPut("/{id:int}", async (int id, RoomUpdateDto dto, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
			await roomService.UpdateAsync(id, dto, principal.GetUserId(), ct) is { } room
				? Results.Ok(room)
				: Results.NotFound()).RequireAuthorization(new AuthorizeAttribute { Roles = AppRoles.Parent });
		
		group.MapDelete("/{id:int}", async (int id, ClaimsPrincipal principal, IRoomService roomService, CancellationToken ct) =>
			await roomService.DeleteAsync(id, principal.GetUserId(), ct) ? Results.Ok() : Results.NotFound())
			.RequireAuthorization(new AuthorizeAttribute { Roles = $"{AppRoles.Parent},{AppRoles.Admin}" });
	}
}