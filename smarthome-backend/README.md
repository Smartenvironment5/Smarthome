# SmartHome Backend API

## Tech Stack
- .NET 10.0 (Minimal API)
- Entity Framework Core (Npgsql)
- PostgreSQL 18 (via Docker)
- Swagger / OpenAPI

## Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/)
- [just](https://github.com/casey/just) (recommended for running the scripts in the `justfile`)
- [Git](https://git-scm.com/)

Install `just` on Windows via PowerShell:
```powershell
winget install Casey.Just
```

## Getting Started

### 1. Clone the repository
```bash
git clone [https://github.com/Smartenvironment5/SmartHome-backend](https://github.com/Smartenvironment5/SmartHome-backend)
cd SmartHome-backend
```

### 2. Configure User Secrets (API key & database connection)
Store your local Urban Sense API key and PostgreSQL connection string via .NET User Secrets:
```bash
dotnet user-secrets set "UrbanSense:Key" "<your-api-key>" --project src/SmartHome.Api
dotnet user-secrets set "ConnectionStrings:smarthome" "Host=localhost;Port=5432;Database=smarthome;Username=postgres;Password=Dev_Password123!" --project src/SmartHome.Api
```
> **Notes:**
> - Without a valid Urban Sense API key, the API will still run normally, though `UrbanApiPoller` will log a `401 (Access Denied)` warning every few seconds.
> - The connection string above matches the default credentials in `docker-compose.yml`. If you use a local PostgreSQL/pgAdmin instance instead of Docker, replace `Username` and `Password` with your own credentials.

### 3. Start Docker Desktop and the PostgreSQL database
1. Open **Docker Desktop** and wait until **Engine running** (green) appears in the bottom-left corner.
2. Start the database container:
   ```bash
   just db-up
   ```
   *(Use `just db-reset` if you need to tear down and rebuild the container and volume from scratch.)*
3. Verify with `docker ps` that `smarthome-db` has the status `Up ... (healthy)` on port `5432`.
4. Apply migrations and create the database tables:
   ```bash
   just db-update
   ```

### 4. Start the API
```bash
just run
```
- The API will now be listening on `http://localhost:5100`.
- Open the Swagger UI: [**http://localhost:5100/swagger/index.html**](http://localhost:5100/swagger/index.html)
- Test `GET /health/db` in Swagger to confirm the database returns `200 OK`.

## Connecting with the React Frontend

To allow requests from the local React frontend (`http://localhost:5173`), make sure CORS is enabled in `src/SmartHome.Api/Program.cs`:

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
```
And right after `var app = builder.Build();`:
```csharp
app.UseCors("Frontend");
```

## Useful `just` Commands

| Command | Description |
| :--- | :--- |
| `just db-up` | Starts the PostgreSQL Docker container in the background |
| `just db-reset` | Removes the container and volume and rebuilds the database cleanly |
| `just db-update` | Applies Entity Framework migrations and updates the database schema |
| `just run` | Builds and starts the Minimal API on `http://localhost:5100` |

## Troubleshooting

- **`failed to connect to the docker API ... dockerDesktopLinuxEngine`:** Docker Desktop is not running. Start Docker Desktop first and wait for the engine to initialize.
- **`smarthome-db` keeps restarting (`Restarting (1)`):** Make sure `docker-compose.yml` uses `image: postgres:18` and that any old SQL Server volume has been cleared with `just db-reset`.
- **`yaml: found a tab character where an indentation space is expected`:** YAML files do not allow tab characters for indentation. Replace any tabs in `docker-compose.yml` with spaces.
- **`GET /health/db` returns status `500` (`Database not reachable`):** Verify that `ConnectionStrings:smarthome` is set in `dotnet user-secrets` and run `just db-update`.

## Tests
- to set up a local test database, make a database called "smarthome_test" in your postgresql/pgadmin
- Store your PostgreSQL connection string via .NET User Secrets:
- run: "dotnet user-secrets set "ConnectionStrings:smarthome_test" "Host=localhost;Port=5432;Database=smarthome_test;Username=postgres;Password=YOUR_PASSWORD" --project src/SmartHome.Api

run dotnet test
