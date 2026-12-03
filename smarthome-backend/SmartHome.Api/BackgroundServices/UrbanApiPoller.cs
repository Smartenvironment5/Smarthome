using System.Diagnostics;

using SmartHome.Api.Clients;

namespace SmartHome.Api.BackgroundServices;

public class UrbanApiPoller(UrbanApiClient client, ILogger<UrbanApiPoller> logger) : BackgroundService
{
	// Per device de laatste meting en historie. Endpoints lezen alleen deze cache,
	// zodat bezoekers de rate limit van Urban Sense (60 per minuut) nooit raken.
	public IReadOnlyDictionary<string, UrbanData> Latest { get; private set; } = new Dictionary<string, UrbanData>();
	public IReadOnlyDictionary<string, UrbanTelemetry> Telemetry { get; private set; } = new Dictionary<string, UrbanTelemetry>();

	protected override async Task ExecuteAsync(CancellationToken ct)
	{
		using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
		do
		{
			try
			{
				var devices = await client.GetDevicesAsync(ct);
				var latest = new Dictionary<string, UrbanData>();
				var telemetry = new Dictionary<string, UrbanTelemetry>();

				foreach (var device in devices?.devices ?? [])
				{
					var id = device.deviceId;
					try
					{
						var data = await client.GetLatestAsync(id, ct);
						if (data is not null) latest[id] = data;
						var history = await client.GetTelemetryAsync(id, 500, ct);
						if (history is not null) telemetry[id] = history;
					}
					catch (HttpRequestException ex)
					{
						// Eén kapot device mag de rest niet tegenhouden; houd de vorige data.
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
}