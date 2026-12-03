namespace SmartHome.Api.Models;

public class AppRoles
{
	public const string Admin = "Admin";
	public const string Parent = "Parent";
	public const string Child = "Child";
	
	public static readonly string[] All = [ Admin, Parent, Child ];
}