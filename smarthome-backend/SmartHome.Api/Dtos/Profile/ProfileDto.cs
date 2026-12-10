namespace SmartHome.Api.Dtos.Profile;

// Wat de gebruiker op zijn profielpagina ziet (geen wachtwoord of andere gevoelige velden)
public record ProfileDto(
	string UserName,
	string Email,
	string? PhoneNumber,
	DateOnly BirthDate,
	string Address,
	List<string> Roles,
	List<string> ApiLinks);
