namespace SmartHome.Api.Endpoints;

// Buitenweer van Open-Meteo: de tweede databron naast de Urban Sense-sensoren
public static class WeatherEndpoints
{
	// Rijswijk, omdat de meetpunten "urban-sense-rijswijk-..." heten (nog checken bij de PO)
	private const string Locatie = "latitude=52.04&longitude=4.33";
	private const string Waarden = "temperature_2m,relative_humidity_2m,surface_pressure";

	public static void MapWeatherEndpoints(this IEndpointRouteBuilder app)
	{
		// Buitenweer van nu
		app.MapGet("/weather", (IHttpClientFactory factory, CancellationToken ct) =>
			HaalOp(factory, $"current={Waarden}", ct))
			.WithTags("Weather");

		// Buitenweer van de afgelopen 6 uur (elke 15 minuten een waarde)
		app.MapGet("/weather/history", (IHttpClientFactory factory, CancellationToken ct) =>
			HaalOp(factory, $"minutely_15={Waarden}&past_minutely_15=24&forecast_minutely_15=0", ct))
			.WithTags("Weather");
	}

	// Vraagt het weer op bij Open-Meteo en stuurt de JSON door naar de frontend
	private static async Task<IResult> HaalOp(IHttpClientFactory factory, string vraag, CancellationToken ct)
	{
		try
		{
			var client = factory.CreateClient("weer");
			var json = await client.GetStringAsync($"forecast?{Locatie}&{vraag}&timezone=UTC", ct);
			return Results.Content(json, "application/json");
		}
		catch (Exception ex) when (ex is HttpRequestException || (ex is TaskCanceledException && !ct.IsCancellationRequested))
		{
			return Results.Problem(
				title: "Weer-API is tijdelijk niet bereikbaar.",
				statusCode: StatusCodes.Status503ServiceUnavailable);
		}
	}
}
