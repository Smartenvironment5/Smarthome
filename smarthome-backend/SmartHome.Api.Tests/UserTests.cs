using System.Net;
using System.Net.Http.Json;

using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

using SmartHome.Api.Dtos.Auth;
using SmartHome.Api.Models;

using TestAPI.Tests;

namespace backend_portfolio.Tests;

[Collection("Api")]
public class UserTests(ApiFactory factory)
{

    [Fact]
    public async Task Register_gebruiker_gast_200()
    {
        //Arrange
    

        var client = factory.CreateClient();
        var username = $"testuser{Guid.NewGuid()}";
        var email = $"{Guid.NewGuid()}@test.nl";
        var date = new DateOnly(2000, 2, 1);
        var phonenumber = $"{Guid.NewGuid()}";
        var adress = $"{Guid.NewGuid()}";
        var Password = "Test123!";

        await client.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));


        //act
        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterDto(username, email, Password, date, phonenumber, adress));

        //Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var scope = factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var user = await userManager.FindByEmailAsync(email);

        Assert.NotNull(user);
        var ts = await response.Content.ReadFromJsonAsync<UserInfoDto>();
        Assert.Equal(ts.Email, email);
        await client.PostAsync("/api/auth/Logout", null);

    }

    [Fact]
    public async Task ongeldig_register_geeft_400()
    {
        //Arrange
        var client = factory.CreateClient();
        await client.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));
        var email = $"{Guid.NewGuid()}@test.nl";
        var password = "123";

        //Act
        var response = await client.PostAsJsonAsync("/api/auth/Register", new { email, password });

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }


    [Fact]
    public async Task Login_juist_Geeft_Cookie_200()
    {
        //Arrange
        var client = factory.CreateClient();
        await client.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));
        var username = $"testuser{Guid.NewGuid()}";
        var email = $"{Guid.NewGuid()}@test.nl";
        var date = new DateOnly(2000, 2, 1);
        var phonenumber = $"{Guid.NewGuid()}";
        var adress = $"{Guid.NewGuid()}";
        var password = "Test123!";
        var register = await client.PostAsJsonAsync("/api/auth/register", new RegisterDto(username, email, password, date, phonenumber, adress));



        //Act
        var response = await client.PostAsJsonAsync("/api/auth/login", new LoginDto( email, password ));

        //Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var me = await client.GetFromJsonAsync<UserInfoDto>("/api/auth/me");
        Assert.True(response.Headers.Contains("Set-Cookie"));

    }

    [Fact]
    public async Task Login_fout_Wachtwoord_401()
    {
        //Arrange
        var client = factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.nl";
        var password = "Test123!";
        var wrongPassword = "FoutWachtwoord1!";
        await client.PostAsJsonAsync("/api/auth/Login", new LoginDto("admin@example.com", "Admin123!"));
        await client.PostAsJsonAsync("/api/auth/register", new RegisterDto($"testuser{Guid.NewGuid():N}", email, password, new DateOnly(2000, 2, 1), "0612345678", "Teststraat 1"));

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = wrongPassword });

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }


        [Fact]
    public async Task Me_zonder_login_geeft_401()
    {
        //arrange
        var client = factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_met_login_geeft_200()
    {
        //arrange
        var client = await factory.MaakClientAsync("Parent");

        // Act
        var response = await client.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

}