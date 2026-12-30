using System.Net;
using System.Net.Http.Json;

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using SmartHome.Api.Data;
using SmartHome.Api.Dtos.Auth;
using SmartHome.Api.Dtos.Profile;
using SmartHome.Api.Dtos.Room;
using SmartHome.Api.Dtos.Users;
using SmartHome.Api.Models;

namespace TestAPI.Tests;

// Admin beheert andere accounts: verwijderen, gegevens inzien en aanpassen
[Collection("Api")]
public class UserBeheerTests(ApiFactory factory)
{
    // Ingelogde admin + een nieuwe gebruiker met één kamer (API-koppeling)
    private async Task<(HttpClient Admin, string Id, string Email)> MaakGebruikerMetKamerAsync()
    {
        var admin = factory.CreateClient();
        await admin.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));

        var email = $"{Guid.NewGuid():N}@test.nl";
        await admin.PostAsJsonAsync("/api/auth/register", new RegisterDto(
            $"testuser{Guid.NewGuid():N}", email, "Test123!", new DateOnly(2000, 2, 1), "0612345678", "Teststraat 1"));

        using var scope = factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await userManager.FindByEmailAsync(email);
        db.Rooms.Add(new Room { Name = "Woonkamer", ApiLink = "https://example.com/api", UserId = user!.Id });
        await db.SaveChangesAsync();

        return (admin, user.Id, email);
    }

    [Fact]
    public async Task Admin_verwijdert_account_met_kamers_204()
    {
        var (admin, id, _) = await MaakGebruikerMetKamerAsync();

        var response = await admin.DeleteAsync($"/users/{id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.False(await db.Users.AnyAsync(u => u.Id == id));
        Assert.False(await db.Rooms.AnyAsync(r => r.UserId == id));
    }

    [Fact]
    public async Task Verwijderd_account_kan_niet_meer_inloggen_401()
    {
        var (admin, id, email) = await MaakGebruikerMetKamerAsync();
        await admin.DeleteAsync($"/users/{id}");

        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/Login", new LoginDto(email, "Test123!"));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Ouder_kan_geen_account_verwijderen_403()
    {
        var (_, id, _) = await MaakGebruikerMetKamerAsync();
        var ouder = await factory.MaakClientAsync("Parent");

        var response = await ouder.DeleteAsync($"/users/{id}");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Admin_kan_eigen_account_niet_verwijderen_400()
    {
        var admin = factory.CreateClient();
        await admin.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));
        using var scope = factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var zelf = await userManager.FindByEmailAsync("admin@example.com");

        var response = await admin.DeleteAsync($"/users/{zelf!.Id}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Admin_ziet_gegevens_zonder_wachtwoord_200()
    {
        var (admin, id, email) = await MaakGebruikerMetKamerAsync();

        var response = await admin.GetAsync($"/users/{id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("password", json, StringComparison.OrdinalIgnoreCase);
        var details = await response.Content.ReadFromJsonAsync<UserDetailsDto>();
        Assert.Equal(email, details!.Email);
        Assert.Single(details.Rooms);
    }

    [Fact]
    public async Task Admin_past_gegevens_van_ander_aan_200()
    {
        var (admin, id, _) = await MaakGebruikerMetKamerAsync();
        var nieuwEmail = $"{Guid.NewGuid():N}@test.nl";
        var dto = new ProfileUpdateDto($"nieuw{Guid.NewGuid():N}", nieuwEmail, "0698765432", new DateOnly(1999, 5, 5), "Nieuwestraat 2");

        var response = await admin.PutAsJsonAsync($"/users/{id}", dto);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var details = await response.Content.ReadFromJsonAsync<UserDetailsDto>();
        Assert.Equal(nieuwEmail, details!.Email);
        Assert.Equal("Nieuwestraat 2", details.Address);
    }

    [Fact]
    public async Task Admin_past_api_link_van_ander_aan_200()
    {
        var (admin, id, _) = await MaakGebruikerMetKamerAsync();
        var details = await admin.GetFromJsonAsync<UserDetailsDto>($"/users/{id}");
        var kamerId = details!.Rooms[0].Id;

        var response = await admin.PutAsJsonAsync($"/users/{id}/rooms/{kamerId}", new RoomUpdateDto("Keuken", "https://example.com/nieuw"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var kamer = await response.Content.ReadFromJsonAsync<RoomResponse>();
        Assert.Equal("https://example.com/nieuw", kamer!.ApiLink);
    }

    [Fact]
    public async Task Ouder_kan_gegevens_van_ander_niet_aanpassen_403()
    {
        var (_, id, _) = await MaakGebruikerMetKamerAsync();
        var ouder = await factory.MaakClientAsync("Parent");
        var dto = new ProfileUpdateDto("hacker", "hacker@test.nl", "0600000000", new DateOnly(2000, 1, 1), "Straat 1");

        var response = await ouder.PutAsJsonAsync($"/users/{id}", dto);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Gegevens_aanpassen_met_leeg_email_400()
    {
        var (admin, id, _) = await MaakGebruikerMetKamerAsync();
        var dto = new ProfileUpdateDto("naam", "", "0612345678", new DateOnly(2000, 2, 1), "Teststraat 1");

        var response = await admin.PutAsJsonAsync($"/users/{id}", dto);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
