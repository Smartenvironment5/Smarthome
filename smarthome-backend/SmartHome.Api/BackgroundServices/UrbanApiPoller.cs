using System.Text.Json;

using SmartHome.Api.Clients;

namespace SmartHome.Api.BackgroundServices;

public class UrbanApiPoller(UrbanApiClient client, ILogger<UrbanApiPoller> logger) : BackgroundService
{
	private readonly SemaphoreSlim _pollLock = new(1, 1);
	private DateTime _lastManualAttemptUtc = DateTime.MinValue;
	private static readonly TimeSpan RetryCooldown = TimeSpan.FromSeconds(15);

	// Per device de laatste meting en historie. Endpoints lezen alleen deze cache,
	// zodat bezoekers de rate limit van Urban Sense (60 per minuut) nooit raken.
	public IReadOnlyDictionary<string, UrbanData> Latest { get; private set; } = new Dictionary<string, UrbanData>();
	public IReadOnlyDictionary<string, UrbanTelemetry> Telemetry { get; private set; } = new Dictionary<string, UrbanTelemetry>();
	public bool IsApiDown { get; private set; }

	protected override async Task ExecuteAsync(CancellationToken ct)
	{
		using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
		do
		{
			await PollOnceAsync(ct);
		}
		while (await timer.WaitForNextTickAsync(ct));
	}

	// Handmatige herpoging (knop "Opnieuw proberen") met 15s cooldown binnen de lock tegen de rate limit.
	public async Task PollNowAsync(CancellationToken ct = default)
	{
		await _pollLock.WaitAsync(ct);
		try
		{
			if (DateTime.UtcNow - _lastManualAttemptUtc < RetryCooldown) return;
			_lastManualAttemptUtc = DateTime.UtcNow;
			await PollCoreAsync(ct);
		}
		finally
		{
			_pollLock.Release();
		}
	}

	public async Task PollOnceAsync(CancellationToken ct = default)
	{
		await _pollLock.WaitAsync(ct);
		try
		{
			await PollCoreAsync(ct);
		}
		finally
		{
			_pollLock.Release();
		}
	}

	private async Task PollCoreAsync(CancellationToken ct)
	{
		try
		{
			var devices = await client.GetDevicesAsync(ct);
			var deviceList = devices?.devices;
			if (deviceList is null || deviceList.Count == 0)
			{
				IsApiDown = true;
				logger.LogWarning("External sensor API returned no devices");
				return;
			}

			var latest = new Dictionary<string, UrbanData>();
			var telemetry = new Dictionary<string, UrbanTelemetry>();
			var failedCount = 0;

			foreach (var device in deviceList)
			{
				var id = device.deviceId;
				try
				{
					var data = await client.GetLatestAsync(id, ct);
					if (data is not null) latest[id] = data;
					var history = await client.GetTelemetryAsync(id, 500, ct);
					if (history is not null) telemetry[id] = history;
				}
				catch (Exception ex) when (ex is HttpRequestException or JsonException || (ex is TaskCanceledException && !ct.IsCancellationRequested))
				{
					// Eén kapot of traag device mag de rest niet tegenhouden; houd de vorige data.
					failedCount++;
					logger.LogWarning(ex, "Polling device {Device} failed", id);
				}

				if (!latest.ContainsKey(id) && Latest.TryGetValue(id, out var oldData)) latest[id] = oldData;
				if (!telemetry.ContainsKey(id) && Telemetry.TryGetValue(id, out var oldHistory)) telemetry[id] = oldHistory;
			}

			if (failedCount == deviceList.Count)
			{
				IsApiDown = true;
				logger.LogWarning("Polling failed for all {Count} devices", deviceList.Count);
				return;
			}

			Latest = latest;
			Telemetry = telemetry;
			IsApiDown = false;
			logger.LogInformation("Polled {Count} devices", latest.Count);
		}
		catch (Exception ex) when (!ct.IsCancellationRequested)
		{
			IsApiDown = true;
			logger.LogWarning(ex, "Polling external API failed");
		}
	}
}