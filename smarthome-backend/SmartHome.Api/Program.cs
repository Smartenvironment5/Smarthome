using Azure;

using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using SmartHome.Api.BackgroundServices;
using SmartHome.Api.Abstractions;
using SmartHome.Api.Clients;
using SmartHome.Api.Data;
using SmartHome.Api.Endpoints;
using SmartHome.Api.Models;
using SmartHome.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddUserSecrets<Program>(optional: true);

var connectionString = builder.Environment.IsEnvironment("Testing")
    ? builder.Configuration.GetConnectionString("smarthome_test")
    : builder.Configuration.GetConnectionString("smarthome");

builder.Services.AddDbContext<AppDbContext>(options =>
	options.UseNpgsql(connectionString));

builder.Services.AddIdentity<User, IdentityRole>(options =>
	{
		options.User.RequireUniqueEmail = true;
	})
	.AddEntityFrameworkStores<AppDbContext>();

builder.Services.ConfigureApplicationCookie(options =>
{
	options.Cookie.Name = "Smarthome";
	options.Cookie.HttpOnly = true;
	options.Cookie.SameSite = SameSiteMode.Lax;
	options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() 
		? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;

	options.Events.OnRedirectToLogin = context =>
	{
		context.Response.StatusCode = StatusCodes.Status401Unauthorized;
		return Task.CompletedTask;
	};
	options.Events.OnRedirectToAccessDenied = context =>
	{
		context.Response.StatusCode = StatusCodes.Status403Forbidden;
		return Task.CompletedTask;
	};
});

builder.Services.AddAuthorization(options =>
{
	options.AddPolicy("HouseholdMember", policy =>
		policy.RequireRole(AppRoles.Admin, AppRoles.Parent, AppRoles.Child));
});

builder.Services.AddCors(options =>
{
	options.AddPolicy("Frontend", policy =>
	{
		policy.WithOrigins("http://localhost:5173", "https://localhost:5173")
			.AllowAnyHeader()
			.AllowAnyMethod()
			.AllowCredentials();
	});
});

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IRoomService, RoomService>();
builder.Services.AddValidation();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddHttpClient<UrbanApiClient>(options =>
{
	options.BaseAddress = new Uri("https://urban-sense-api.azure-api.net/urban-sense/");
	options.Timeout = TimeSpan.FromSeconds(10);
	options.DefaultRequestHeaders.Add("Ocp-Apim-Subscription-Key", builder.Configuration["UrbanSense:Key"]);
});
// Weer-API (Open-Meteo): gratis, geen key nodig
builder.Services.AddHttpClient("weer", c =>
{
	c.BaseAddress = new Uri("https://api.open-meteo.com/v1/");
	c.Timeout = TimeSpan.FromSeconds(10);
});
builder.Services.AddSingleton<UrbanApiPoller>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<UrbanApiPoller>());

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders =
        ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

// Vang onverwachte fouten af zodat stack-traces en API-keys nooit naar de frontend lekken.
app.UseExceptionHandler(errApp => errApp.Run(async context =>
{
	await Results.Problem(
		title: "Er ging iets mis op de server. Probeer het later opnieuw.",
		statusCode: StatusCodes.Status500InternalServerError).ExecuteAsync(context);
}));

if (!app.Environment.IsDevelopment())
{
	app.UseHsts();
}

app.UseForwardedHeaders();
app.UseHttpsRedirection();
app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();


using (var scope = app.Services.CreateScope())
{
	var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
	await db.Database.MigrateAsync();

	var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
	await RoleSeeder.SeedRolesAsync(roleManager);

	if (app.Environment.IsDevelopment())
	{
		var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
		await AdminSeeder.SeedAdminAsync(userManager, app.Configuration);
	}
}

if (app.Environment.IsDevelopment())
{
	app.UseSwagger();
	app.UseSwaggerUI();

	app.MapGet("/health/db", async (AppDbContext db) =>
		await db.Database.CanConnectAsync()
			? Results.Ok("Database reachable")
			: Results.Problem("Database not reachable"));

	app.MapGet("/test", (UrbanApiPoller poller) => poller.Latest.Values);
}

app.MapGet("/", () => "Hello World!");
app.MapAuthEndpoints();
app.MapRoomEndpoints();
app.MapUserEndpoints(); // admin: gebruikers en rollen (US-17)
app.MapWeatherEndpoints(); // buitenweer (Open-Meteo): /weather en /weather/history
app.MapProfileEndpoints(); // eigen profiel: /profile

app.MapGet("/devices/latest", async (UrbanApiPoller poller, CancellationToken ct, bool refresh = false) =>
{
	if (refresh) await poller.PollNowAsync(ct);
	if (poller.IsApiDown)
	{
		return Results.Problem(
			title: "De gekoppelde sensor-API is tijdelijk niet bereikbaar. Probeer het opnieuw.",
			statusCode: StatusCodes.Status503ServiceUnavailable);
	}
	return Results.Ok(poller.Latest.Values);
}).RequireAuthorization("HouseholdMember");

app.MapGet("/devices/{deviceId}/telemetry", async (string deviceId, UrbanApiPoller poller, CancellationToken ct, bool refresh = false) =>
{
	if (refresh) await poller.PollNowAsync(ct);
	if (poller.IsApiDown)
	{
		return Results.Problem(
			title: "De gekoppelde sensor-API is tijdelijk niet bereikbaar. Probeer het opnieuw.",
			statusCode: StatusCodes.Status503ServiceUnavailable);
	}
	return poller.Telemetry.TryGetValue(deviceId, out var history) ? Results.Ok(history) : Results.NotFound();
}).RequireAuthorization("HouseholdMember");

app.Run();

public partial class Program { }