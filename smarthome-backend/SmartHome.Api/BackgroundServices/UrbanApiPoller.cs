using Microsoft.EntityFrameworkCore;

using SmartHome.Api.Clients;
using SmartHome.Api.Data;
using SmartHome.Api.Models;

namespace SmartHome.Api.BackgroundServices;

public class UrbanApiPoller(UrbanApiClient client,IServiceScopeFactory scopeFactory, ILogger<UrbanApiPoller> logger) : BackgroundService
{
	public IReadOnlyDictionary<string, UrbanData> Latest { get; private set; } = new Dictionary<string, UrbanData>();
	public IReadOnlyDictionary<string, UrbanTelemetry> Telemetry { get; private set; } = new Dictionary<string, UrbanTelemetry>();

	protected override async Task ExecuteAsync(CancellationToken ct)
	{
		await RunLatestAsync(ct);
		await RunTelemetryAsync(ct);
	}

	private async Task RunLatestAsync(CancellationToken ct)
	{
		using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
		do
		{
			try
			{
				var devices = await client.GetDevicesAsync(ct);
				var latest = new Dictionary<string, UrbanData>();
				var telemetry = new Dictionary<string, UrbanTelemetry>();
				
				using var scope = scopeFactory.CreateScope();
				var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
				
				foreach (var device in devices?.devices ?? [])
				{
					var id = device.deviceId;
					try
					{
						var data = await client.GetLatestAsync(id, ct);
						if (data is not null)
						{
							latest[id] = data;
						}
						var history = await client.GetTelemetryAsync(id, 500, ct);
						if (history is not null) telemetry[id] = history;
					}
					catch (HttpRequestException ex)
					{
						logger.LogWarning(ex, "Polling device {Device} failed", id);
					}
					if (!latest.ContainsKey(id) && Latest.TryGetValue(id, out var oldData)) latest[id] = oldData;
					if (!telemetry.ContainsKey(id) && Telemetry.TryGetValue(id, out var oldHistory)) telemetry[id] = oldHistory;
				}

				Latest = latest;
				Telemetry = telemetry;
				logger.LogInformation("Polled {Count} devices", latest.Count);
			}
			catch (Exception ex) when (ex is not OperationCanceledException)
			{
				logger.LogWarning(ex, "Polling external API failed");
			}
		}
		while (await timer.WaitForNextTickAsync(ct));
	}
	
	private async Task RunTelemetryAsync(CancellationToken ct)
	{
		using var timer = new PeriodicTimer(TimeSpan.FromMinutes(10));
		
		do
		{
			try
			{
				var devices = await client.GetDevicesAsync(ct);
				var deviceData = new Dictionary<string, UrbanData>();
				
				foreach (var device in devices?.devices ?? [])
				{
					var res = await client.GetLatestAsync(device.deviceId, ct);
					if (res is not null)
					{
						deviceData[device.deviceId] = res;
					}
				}
				if (deviceData.Count == 0) continue;
				
				using var scope = scopeFactory.CreateScope();
				var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

				var deviceIds = deviceData.Keys.ToList();
				var existingDevices = await db.UrbanDevices
					.Where(d => deviceIds.Contains(d.deviceId))
					.ToDictionaryAsync(d => d.deviceId, ct);
				
				var cutoff = DateTime.UtcNow.AddMonths(-6);

				foreach (var (deviceId, data) in deviceData ?? [])
				{
					if (!existingDevices.TryGetValue(deviceId, out var urbanDevice))
					{
						// If the device isnt in the db yet, add once with empty measurements
						urbanDevice = new UrbanDevice
						{
							deviceId = data.DeviceId,
							deviceName = data.DeviceName,
							measurements = []
						};
						db.UrbanDevices.Add(urbanDevice);
					}
					
					urbanDevice.measurements.RemoveAll(m => m.timestamp <= cutoff);
					
					var timestampUtc = data.Timestamp.Kind == DateTimeKind.Utc
						? data.Timestamp
						: DateTime.SpecifyKind(data.Timestamp, DateTimeKind.Utc);
					
					var alreadyExists = urbanDevice.measurements
						.Any(m => m.timestamp == timestampUtc);
					
					if (!alreadyExists)
					{
						urbanDevice.measurements.Add(new UrbanMeasurement(
							timestampUtc,
							data.MsgCount,
							data.Temperature,
							data.Pressure,
							data.Humidity
						));
					}
				}
				await db.SaveChangesAsync(ct);
				
			}
			catch (HttpRequestException ex)
			{
				logger.LogWarning(ex, "Polling urban devices failed.");
			}
			catch (Exception ex) when (ex is not OperationCanceledException)
			{
				logger.LogError(ex, "Unexpected error in telemetry background task.");
			}
			
		} while (await timer.WaitForNextTickAsync(ct));
	}
}