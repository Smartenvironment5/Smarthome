
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SmartHome.Api.Models;

namespace SmartHome.Api.Data;

public class AppDbContext : IdentityDbContext<User>
{

    public DbSet<Room> Rooms => Set<Room>();
    public DbSet<UrbanDevice> UrbanDevices => Set<UrbanDevice>();

    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    { }
    
    protected override void OnModelCreating(ModelBuilder builder)
    {
	    base.OnModelCreating(builder);

	    builder.Entity<Room>()
		    .HasOne(r => r.User)
		    .WithMany(u => u.Rooms)
		    .HasForeignKey(r => r.UserId)
		    .OnDelete(DeleteBehavior.Cascade);
	    
	    builder.Entity<UrbanDevice>(entity =>
	    {
		    entity.HasIndex(d => d.deviceId).IsUnique();
		    entity.OwnsMany(d => d.measurements, m => m.ToJson());
	    });
    }
}
