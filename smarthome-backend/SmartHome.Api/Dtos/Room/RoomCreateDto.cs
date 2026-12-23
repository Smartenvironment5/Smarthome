using System.ComponentModel.DataAnnotations;

using SmartHome.Api.Validation;

namespace SmartHome.Api.Dtos.Room;

public record RoomCreateDto(
	[Required, StringLength(100)] string Name,
	[Required, HttpUrl] string ApiLink);