using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using SmartHome.Api.Data;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using SmartHome.Api.Data;
using SmartHome.Api.Data;
using SmartHome.Api.Dtos.Auth;
using Microsoft.AspNetCore.Builder;
using SmartHome.Api.Models;






namespace TestAPI.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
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

    public async Task<HttpClient> MaakClientAsync(string? rol = null, Boolean login = false)
    {



        var client = CreateClient();
        if (rol is null)
        {
            return client;
        }
        ;

        await client.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));

        var username = "testUser";
        var email = "testuser@gmail.com";
        var date = new DateOnly(2000, 2, 1);
        var phonenumber = "123123123";
        var adress = "testadres";
        var Password = "Test123!";
        var registerUser = new RegisterDto(username, email, Password, date, phonenumber, adress);



        await client.PostAsJsonAsync("/api/auth/register", registerUser);

        using var scope = Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var user = await userManager.FindByEmailAsync(email);

        await userManager.AddToRoleAsync(user!, rol);

        var loginUser = new LoginDto(email, Password);



        await client.PostAsJsonAsync("/UserManager/Login", loginUser);
        return client;
    }

}

