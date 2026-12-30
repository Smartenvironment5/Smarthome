using System.Security.Claims;

using SmartHome.Api;
using SmartHome.Api.Abstractions;
using SmartHome.Api.Dtos.Auth;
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

    [Fact] // UNIT-14
    public Task Registreren_kind_zonder_ouder() =>
        VerwachtRegistratieFout(
            Geldig with { Role = AppRoles.Child, ParentId = null },
            "Een kind moet gekoppeld zijn aan een ouder.");
}