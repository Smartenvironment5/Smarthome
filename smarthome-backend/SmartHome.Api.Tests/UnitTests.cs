using System.Net;
using System.Security.Claims;
using System.Text;

using Microsoft.Extensions.Logging.Abstractions;

using SmartHome.Api;
using SmartHome.Api.Abstractions;
using SmartHome.Api.BackgroundServices;
using SmartHome.Api.Clients;
using SmartHome.Api.Dtos.Auth;
using SmartHome.Api.Dtos.Profile;
using SmartHome.Api.Models;
using SmartHome.Api.Services;

namespace TestAPI.Tests;

// Unittests: losse logica, zonder API en zonder database.
// De services krijgen null! mee, omdat deze controles stoppen voordat de database nodig is.
public class UnitTests
{
    private static readonly RegisterDto Geldig = new(
        "testuser", "test@test.nl", "Test123!", new DateOnly(2000, 2, 1), "0612345678", "Teststraat 1");

    private static async Task VerwachtRegistratieFout(RegisterDto dto, string fout)
    {
        var service = new AuthService(null!, null!);

        var result = await service.RegisterAsync(dto);

        Assert.False(result.Succeeded);
        Assert.Contains(fout, result.Errors);
    }

    [Fact] // UNIT-01
    public Task Registreren_zonder_adres() =>
        VerwachtRegistratieFout(Geldig with { Address = "" }, "Alle velden zijn verplicht.");

    [Fact] // UNIT-02
    public Task Registreren_zonder_gebruikersnaam() =>
        VerwachtRegistratieFout(Geldig with { Username = "" }, "Alle velden zijn verplicht.");

    [Fact] // UNIT-03
    public Task Registreren_zonder_email() =>
        VerwachtRegistratieFout(Geldig with { Email = "" }, "Alle velden zijn verplicht.");

    [Fact] // UNIT-04
    public Task Registreren_zonder_wachtwoord() =>
        VerwachtRegistratieFout(Geldig with { Password = "" }, "Alle velden zijn verplicht.");

    [Fact] // UNIT-05
    public Task Registreren_zonder_telefoonnummer() =>
        VerwachtRegistratieFout(Geldig with { PhoneNumber = "" }, "Alle velden zijn verplicht.");

    [Fact] // UNIT-06
    public Task Registreren_met_geboortedatum_in_de_toekomst() =>
        VerwachtRegistratieFout(
            Geldig with { BirthDate = DateOnly.FromDateTime(DateTime.Today).AddDays(1) },
            "Vul een geldige geboortedatum in.");

    [Fact] // UNIT-07
    public Task Registreren_zonder_geboortedatum() =>
        VerwachtRegistratieFout(Geldig with { BirthDate = default }, "Vul een geldige geboortedatum in.");

    [Fact] // UNIT-08
    public Task Registreren_met_ongeldige_rol() =>
        VerwachtRegistratieFout(Geldig with { Role = "Gast" }, "Kies een geldige rol.");

    [Fact] // UNIT-09
    public async Task Inloggen_zonder_email()
    {
        var service = new AuthService(null!, null!);

        var result = await service.LoginAsync(new LoginDto("", "Test123!"));

        Assert.Null(result);
    }

    [Fact] // UNIT-10
    public async Task Inloggen_zonder_wachtwoord()
    {
        var service = new AuthService(null!, null!);

        var result = await service.LoginAsync(new LoginDto("test@test.nl", ""));

        Assert.Null(result);
    }

    [Fact] // UNIT-11
    public async Task Ongeldige_rol_wijzigen()
    {
        var service = new UserService(null!);

        var result = await service.ChangeRoleAsync("123", "Gast");

        Assert.Equal(ChangeRoleResult.InvalidRole, result);
    }

    [Fact] // UNIT-12
    public void Gebruikers_id_uitlezen()
    {
        var gebruiker = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, "123")]));

        Assert.Equal("123", gebruiker.GetUserId());
    }

    [Fact] // UNIT-13
    public void Ingelogde_gebruiker_herkennen()
    {
        var gebruiker = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(ClaimTypes.Email, "test@test.nl"), new Claim(ClaimTypes.Role, "Parent")]));

        var info = new AuthService(null!, null!).GetUserInfo(gebruiker);

        Assert.Equal("test@test.nl", info.Email);
        Assert.Contains("Parent", info.Roles);
    }

    private sealed class FakeHandler(Func<HttpRequestMessage, HttpResponseMessage> responder) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(responder(request));
    }

    private static UrbanApiPoller MaakPoller(Func<HttpRequestMessage, HttpResponseMessage> responder)
    {
        var http = new HttpClient(new FakeHandler(responder)) { BaseAddress = new Uri("https://example.test/") };
        return new UrbanApiPoller(new UrbanApiClient(http), NullLogger<UrbanApiPoller>.Instance);
    }

    [Fact] // UNIT-15
    public async Task Poller_zet_IsApiDown_bij_500_van_externe_api()
    {
        var poller = MaakPoller(_ => new HttpResponseMessage(HttpStatusCode.InternalServerError));

        await poller.PollOnceAsync();

        Assert.True(poller.IsApiDown);
    }

    [Fact] // UNIT-16
    public async Task Poller_crasht_niet_bij_netwerkfout()
    {
        var poller = MaakPoller(_ => throw new HttpRequestException("API niet bereikbaar"));

        await poller.PollOnceAsync();

        Assert.True(poller.IsApiDown);
    }

    [Fact] // UNIT-17
    public async Task Poller_herstelt_IsApiDown_wanneer_api_weer_werkt()
    {
        var down = true;
        var poller = MaakPoller(req =>
        {
            if (down) return new HttpResponseMessage(HttpStatusCode.ServiceUnavailable);
            var path = req.RequestUri!.AbsolutePath;
            var json = path.EndsWith("/devices")
                ? """{"devices":[{"deviceId":"d1"}]}"""
                : path.EndsWith("/latest")
                    ? """{"deviceId":"d1","deviceName":"Kamer 1","msgCount":1,"timestamp":"2026-12-30T12:00:00Z","temperature":21,"temperatureUnit":"C","pressure":1015,"pressureUnit":"hPa","humidity":50,"humidityUnit":"percent"}"""
                    : """{"deviceId":"d1","deviceName":"Kamer 1","measurements":[]}""";
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json")
            };
        });

        await poller.PollOnceAsync();
        Assert.True(poller.IsApiDown);

        down = false;
        await poller.PollOnceAsync();

        Assert.False(poller.IsApiDown);
        Assert.True(poller.Latest.ContainsKey("d1"));
    }

    [Fact] // UNIT-18
    public async Task Admin_kan_eigen_account_niet_verwijderen()
    {
        var service = new UserService(null!);

        var result = await service.DeleteAsync("123", "123");

        Assert.Equal(DeleteUserResult.OwnAccount, result);
    }

    [Fact] // UNIT-19
    public async Task Gegevens_van_ander_aanpassen_met_lege_velden()
    {
        var service = new UserService(null!);

        var result = await service.UpdateAsync("123", new ProfileUpdateDto("", "", "", default, ""));

        Assert.NotNull(result);
        Assert.False(result.Succeeded);
        Assert.Contains("Vul een e-mailadres in.", result.Errors);
    }
}
