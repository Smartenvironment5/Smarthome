using Microsoft.AspNetCore.Identity;

namespace SmartHome.Api.Models;

public class User : IdentityUser
{ 
	public DateOnly BirthDate { get; set; }
	public string Address { get; set; }

	public ICollection<Room> Rooms { get; set; } = new List<Room>();
}