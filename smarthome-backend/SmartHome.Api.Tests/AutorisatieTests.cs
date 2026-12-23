using System.Net;
using System.Net.Http.Json;

using SmartHome.Api.Dtos.Auth;
using SmartHome.Api.Dtos.Room;

namespace TestAPI.Tests;

[Collection("Api")]
public class AutorisatieTests(ApiFactory factory)
{
    private static readonly RegisterDto NieuweGebruiker = new(
        "nieuw", "nieuw@test.nl", "Test123!", new DateOnly(2000, 2, 1), "0612345678", "Teststraat 1");

    private static readonly RoomCreateDto NieuweKamer = new("Woonkamer", "https://example.com/api");

    [Fact] // INT-07
    public async Task Gast_kan_niet_registreren_401()
    {
        var client = await factory.MaakClientAsync();

        var response = await client.PostAsJsonAsync("/api/auth/register", NieuweGebruiker);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact] // INT-08
    public async Task Ouder_kan_niet_registreren_403()
    {
        var client = await factory.MaakClientAsync("Parent");

        var response = await client.PostAsJsonAsync("/api/auth/register", NieuweGebruiker);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact] // INT-09
    public async Task Ouder_kan_gebruikers_niet_bekijken_403()
    {
        var client = await factory.MaakClientAsync("Parent");

        var response = await client.GetAsync("/users");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact] // INT-10
    public async Task Kind_kan_geen_kamer_toevoegen_403()
    {
        var client = await factory.MaakClientAsync("Child");

        var response = await client.PostAsJsonAsync("/rooms", NieuweKamer);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact] // INT-11
    public async Task Kind_kan_api_link_niet_wijzigen_403()
    {
        var client = await factory.MaakClientAsync("Child");

        var response = await client.PutAsJsonAsync("/rooms/1", new RoomUpdateDto("Kamer", "https://example.com/nieuw"));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact] // INT-12
    public async Task Ouder_kan_kamer_van_ander_niet_verwijderen_404()
    {
        var eigenaar = await factory.MaakClientAsync("Parent");
        var andere = await factory.MaakClientAsync("Parent");
        var aangemaakt = await eigenaar.PostAsJsonAsync("/rooms", NieuweKamer);
        var kamer = await aangemaakt.Content.ReadFromJsonAsync<RoomResponse>();

        var response = await andere.DeleteAsync($"/rooms/{kamer!.Id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var bestaatNog = await eigenaar.GetAsync($"/rooms/{kamer.Id}");
        Assert.Equal(HttpStatusCode.OK, bestaatNog.StatusCode);
    }
}
