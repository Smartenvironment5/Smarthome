using System.ComponentModel.DataAnnotations;

namespace SmartHome.Api.Dtos.Room;

public record RoomCreateDto(
	[Required, StringLength(100)] string Name,
	[Url] string ApiLink);