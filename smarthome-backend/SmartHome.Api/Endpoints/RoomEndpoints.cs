namespace SmartHome.Api.Endpoints;

public static class RoomEndpoints
{
	public static void AddRoomEndpoints(this IEndpointRouteBuilder app)
	{
		var group = app.MapGroup("/api/rooms").WithTags("Rooms");
	}
}