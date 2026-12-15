using System.ComponentModel.DataAnnotations;

using SmartHome.Api.Validation;

namespace SmartHome.Api.Dtos.Room;

public record RoomUpdateDto(
	[StringLength(100)] string? Name,
	[HttpUrl] string? ApiLink);