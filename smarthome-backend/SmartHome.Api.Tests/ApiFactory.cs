using System.Net.Http.Json;

using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

using SmartHome.Api.Data;
using SmartHome.Api.Dtos.Auth;
using SmartHome.Api.Models;

namespace TestAPI.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
    // Het inlogcookie is "Secure" en wordt daarom alleen via https meegestuurd.
    public ApiFactory() => ClientOptions.BaseAddress = new Uri("https://localhost");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((context, config) =>
        {
            config.AddUserSecrets<Program>();
        });
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        var host = base.CreateHost(builder);

        using var scope = host.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        db.Database.EnsureDeleted();
        db.Database.Migrate();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        RoleSeeder.SeedRolesAsync(roleManager).GetAwaiter().GetResult();

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();

        if (userManager.FindByEmailAsync("admin@example.com").GetAwaiter().GetResult() is null)
        {
            var admin = new User
            {
                UserName = "admin",
                Email = "admin@example.com",
                BirthDate = new DateOnly(1990, 1, 1),
                Address = "Voorbeeldstraat 1",
                PhoneNumber = "0600000000"
            };
            userManager.CreateAsync(admin, "Admin123!").GetAwaiter().GetResult();
            userManager.AddToRoleAsync(admin, AppRoles.Admin).GetAwaiter().GetResult();
        }

        return host;
    }

    public async Task<HttpClient> MaakClientAsync(string? rol = null, string? parentId = null)
    {
        var client = CreateClient();
        if (rol is null)
        {
            return client;
        }

        await client.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));

        // Een kind moet altijd gekoppeld zijn aan een gebruiker met rol "Parent"
        if (rol == AppRoles.Child && string.IsNullOrWhiteSpace(parentId))
        {
            var parentEmail = $"{Guid.NewGuid():N}@test.nl";
            var parentDto = new RegisterDto(
                $"ouder{Guid.NewGuid():N}", parentEmail, "Test123!",
                new DateOnly(1985, 5, 1), "0612345678", "Testadres 1", AppRoles.Parent);
            await client.PostAsJsonAsync("/api/auth/register", parentDto);

            using var scope = Services.CreateScope();
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            var parent = await userManager.FindByEmailAsync(parentEmail);
            parentId = parent!.Id;
        }

        var username = $"testuser{Guid.NewGuid():N}";
        var email = $"{Guid.NewGuid():N}@test.nl";
        var date = new DateOnly(2000, 2, 1);
        var phonenumber = "123123123";
        var adress = "testadres";
        var password = "Test123!";
        var registerUser = new RegisterDto(username, email, password, date, phonenumber, adress, rol, parentId);

        await client.PostAsJsonAsync("/api/auth/register", registerUser);

        var loginUser = new LoginDto(email, password);
        await client.PostAsJsonAsync("/api/auth/Login", loginUser);

        return client;
    }
}