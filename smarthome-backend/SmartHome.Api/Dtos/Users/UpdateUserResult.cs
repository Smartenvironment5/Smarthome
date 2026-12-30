namespace SmartHome.Api.Dtos.Users;

// Uitkomst van gegevens aanpassen: de nieuwe gegevens, of de foutmeldingen
public record UpdateUserResult(UserDetailsDto? User, IReadOnlyList<string> Errors)
{
	public bool Succeeded => User is not null;

	public static UpdateUserResult Success(UserDetailsDto user) => new(user, []);
	public static UpdateUserResult Failure(IEnumerable<string> errors) => new(null, errors.ToList());
}
