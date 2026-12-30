using SmartHome.Api.Clients;

namespace SmartHome.Api.Models;

public class UrbanDevice
{
	public int id { get; set; }
	public string deviceId { get; set; }
	public string deviceName { get; set; }
	public List<UrbanMeasurement> measurements { get; set; }
}