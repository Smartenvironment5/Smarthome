namespace SmartHome.Api.Models;

public class Room
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string? ApiLink { get; set; }

    public string UserId { get; set; } = null!;
    public User User { get; set; } = null!;
}