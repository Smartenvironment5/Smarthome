using Microsoft.AspNetCore.Identity;

namespace SmartHome.Api.Models;

public class User : IdentityUser
{
	public DateOnly BirthDate { get; set; }
	public string Address { get; set; }

	// Self-reference: een gebruiker met rol "Child" is gekoppeld aan een "Parent"
	public string? ParentId { get; set; }
	public User? Parent { get; set; }
	public ICollection<User> Children { get; set; } = new List<User>();

	public ICollection<Room> Rooms { get; set; } = new List<Room>();
}