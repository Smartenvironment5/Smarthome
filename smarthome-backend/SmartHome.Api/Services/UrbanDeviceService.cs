using Microsoft.EntityFrameworkCore;

using SmartHome.Api.Abstractions;
using SmartHome.Api.BackgroundServices;
using SmartHome.Api.Clients;
using SmartHome.Api.Data;

namespace SmartHome.Api.Services;

public class UrbanDeviceService(AppDbContext db, UrbanApiPoller poller) : IUrbanDeviceService
{
	public UrbanData? GetLatest(string deviceId)
	{
		return poller.Latest[deviceId];
	}

	public async Task<List<UrbanMeasurement>?> GetTelemetryAsync(string deviceId, CancellationToken ct)
	{
		return await db.UrbanDevices
			.AsNoTracking()
			.Where(d => d.deviceId == deviceId)
			.Select(d => d.measurements)
			.FirstOrDefaultAsync(ct);
	}
}