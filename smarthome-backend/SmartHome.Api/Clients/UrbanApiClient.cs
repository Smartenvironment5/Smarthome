namespace SmartHome.Api.Clients;

public class UrbanApiClient(HttpClient http)
{
	
	public Task<UrbanData?> GetLatestAsync(string deviceId, CancellationToken ct = default)
		=> http.GetFromJsonAsync<UrbanData>($"devices/{deviceId}/latest", ct);

	public Task<UrbanDeviceList?> GetDevicesAsync(CancellationToken ct = default)
		=> http.GetFromJsonAsync<UrbanDeviceList>("devices", ct);

	public Task<UrbanTelemetry?> GetTelemetryAsync(string deviceId, int limit, CancellationToken ct = default)
		=> http.GetFromJsonAsync<UrbanTelemetry>($"devices/{deviceId}/telemetry?limit={limit}", ct);
}

public record UrbanDeviceList(List<UrbanDeviceRef> devices);

public record UrbanDeviceRef(string deviceId);

// measurements: nieuwste eerst, zoals Urban Sense ze teruggeeft.
public record UrbanTelemetry(string deviceId, string deviceName, List<UrbanMeasurement> measurements);

public record UrbanMeasurement(DateTime timestamp, int msgCount, double temperature, double pressure, double humidity);


// {
// "deviceId": "urban-sense-rijswijk-01",
// "deviceName": "Meetpunt 01",
// "msgCount": 42,
// "timestamp": "2026-09-11T14:59:14.000Z",
// "temperature": 22.04,
// "temperatureUnit": "C",
// "pressure": 1021.32,
// "pressureUnit": "hPa",
// "humidity": 67.36,
// "humidityUnit": "percent"
// }

public record UrbanData(
	string DeviceId,
	string DeviceName,
	int MsgCount,
	DateTime Timestamp,
	double Temperature,
	string TemperatureUnit,
	double Pressure,
	string PressureUnit,
	double Humidity,
	String HumidityUnit);