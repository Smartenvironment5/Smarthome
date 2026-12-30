using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SmartHome.Api.Migrations
{
    /// <inheritdoc />
    public partial class UrbanDataTelemetry : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "UrbanDevices",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    deviceId = table.Column<string>(type: "text", nullable: false),
                    deviceName = table.Column<string>(type: "text", nullable: false),
                    measurements = table.Column<string>(type: "jsonb", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UrbanDevices", x => x.id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UrbanDevices_deviceId",
                table: "UrbanDevices",
                column: "deviceId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UrbanDevices");
        }
    }
}
