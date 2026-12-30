using SmartHome.Api.Dtos.Room;

namespace SmartHome.Api.Dtos.Users;

// Gegevens van een gebruiker voor het beheer-scherm van de admin.
// Bewust zonder wachtwoord(-hash): dat mag nooit naar de frontend.
public record UserDetailsDto(
	string Id,
	string UserName,
	string Email,
	string? PhoneNumber,
	DateOnly BirthDate,
	string Address,
	string Role,
	List<RoomResponse> Rooms);
