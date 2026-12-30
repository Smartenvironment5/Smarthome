using System.Diagnostics.Metrics;

using SmartHome.Api.Clients;

namespace SmartHome.Api.Abstractions;

public interface IUrbanDeviceService
{
	UrbanData? GetLatest(string deviceId);
	Task<List<UrbanMeasurement>?> GetTelemetryAsync(string deviceId, CancellationToken ct);
}