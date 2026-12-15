using Microsoft.EntityFrameworkCore;
using ClaimsWorkbench.Api.Models;

namespace ClaimsWorkbench.Api.Data;

public class ClaimsDbContext : DbContext
{
    public ClaimsDbContext(DbContextOptions<ClaimsDbContext> options)
        : base(options)
    {
    }

    public DbSet<Claim> Claims { get; set; }
    public DbSet<Policy> Policies { get; set; }
    public DbSet<Claimant> Claimants { get; set; }
    public DbSet<ClaimEvent> ClaimEvents { get; set; }
    public DbSet<Document> Documents { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Configure Claim entity
        modelBuilder.Entity<Claim>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.ClaimNumber).IsRequired().HasMaxLength(50); // GUID format: CLM-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
            entity.Property(e => e.Description).HasMaxLength(1000);
            entity.Property(e => e.AssignedTo).HasMaxLength(100);
            entity.HasIndex(e => e.ClaimNumber).IsUnique();
        });

        // Configure Policy entity
        modelBuilder.Entity<Policy>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.PolicyNumber).IsRequired().HasMaxLength(50);
            entity.Property(e => e.PolicyHolderName).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Market).HasMaxLength(50);
            entity.Property(e => e.DeletedBy).HasMaxLength(100);
            entity.HasIndex(e => e.PolicyNumber).IsUnique();
        });

        // Configure Claimant entity
        modelBuilder.Entity<Claimant>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.FirstName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.LastName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Email).HasMaxLength(200);
            entity.Property(e => e.Phone).HasMaxLength(20);
            entity.Property(e => e.Address).HasMaxLength(500);
        });

        // Configure ClaimEvent entity
        modelBuilder.Entity<ClaimEvent>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Description).IsRequired().HasMaxLength(500);
            entity.Property(e => e.Notes).HasMaxLength(2000);
            entity.Property(e => e.CreatedBy).HasMaxLength(100);
        });

        // Configure Document entity
        modelBuilder.Entity<Document>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.FileName).IsRequired().HasMaxLength(255);
            entity.Property(e => e.FileType).HasMaxLength(50);
            entity.Property(e => e.Description).HasMaxLength(500);
            entity.Property(e => e.UploadedBy).HasMaxLength(100);
        });

        // Configure relationships
        modelBuilder.Entity<Claim>()
            .HasOne(c => c.Policy)
            .WithMany(p => p.Claims)
            .HasForeignKey(c => c.PolicyId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Claimant>()
            .HasOne(c => c.Claim)
            .WithMany(c => c.Claimants)
            .HasForeignKey(c => c.ClaimId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<ClaimEvent>()
            .HasOne(e => e.Claim)
            .WithMany(c => c.Events)
            .HasForeignKey(e => e.ClaimId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Document>()
            .HasOne(d => d.Claim)
            .WithMany(c => c.Documents)
            .HasForeignKey(d => d.ClaimId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
