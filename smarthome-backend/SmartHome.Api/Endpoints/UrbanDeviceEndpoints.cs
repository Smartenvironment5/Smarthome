using SmartHome.Api.Abstractions;
using SmartHome.Api.BackgroundServices;

namespace SmartHome.Api.Endpoints;

public static class UrbanDeviceEndpoints
{
	public static void MapUrbanDeviceEnpoints(this IEndpointRouteBuilder app)
	{
		var group = app.MapGroup("/devices")
			.WithTags("UrbanDevice");
			//.RequireAuthorization();

		group.MapGet("list", (UrbanApiPoller poller) => poller.Latest.Keys.ToList());
		
		group.MapGet("latest", (UrbanApiPoller poller) => poller.Latest.Values);

		group.MapGet("/{deviceId}/latest", async (string deviceId, IUrbanDeviceService service) =>
		{
			var res = service.GetLatest(deviceId);
			return res is not null ? Results.Ok(res) : Results.NotFound();
		});

		group.MapGet("/{deviceId}/telemetry", async (string deviceId, IUrbanDeviceService service, CancellationToken ct) =>
		{
			var res = await service.GetTelemetryAsync(deviceId, ct);
			return res is not null ? Results.Ok(res) : Results.NotFound();
		});
	}
}