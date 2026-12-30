FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# restore first, so this layer is cached until the project files change
# (global.json is left out on purpose: the image's own SDK is used)
COPY Directory.Packages.props ./
COPY SmartHome.Api/SmartHome.Api.csproj SmartHome.Api/
RUN dotnet restore SmartHome.Api/SmartHome.Api.csproj

COPY SmartHome.Api/ SmartHome.Api/
RUN dotnet publish SmartHome.Api/SmartHome.Api.csproj -c Release -o /app --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "SmartHome.Api.dll"]
