namespace SmartHome.Api.Dtos.Profile;

// Wat de gebruiker op zijn profielpagina mag aanpassen (rol en wachtwoord horen hier niet bij)
public record ProfileUpdateDto(
	string UserName,
	string Email,
	string PhoneNumber,
	DateOnly BirthDate,
	string Address);
