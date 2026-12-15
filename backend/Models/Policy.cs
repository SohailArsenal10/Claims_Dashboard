namespace ClaimsWorkbench.Api.Models;

public class Policy
{
    public int Id { get; set; }
    public string PolicyNumber { get; set; } = string.Empty;
    public string PolicyHolderName { get; set; } = string.Empty;
    public PolicyType Type { get; set; }
    public DateTime EffectiveDate { get; set; }
    public DateTime ExpirationDate { get; set; }
    public decimal CoverageLimit { get; set; }
    public string Market { get; set; } = string.Empty; // Six markets as per scenario
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    
    // Soft-delete fields
    public DateTime? DeletedAt { get; set; }
    public string? DeletedBy { get; set; }

    // Navigation properties
    public ICollection<Claim> Claims { get; set; } = new List<Claim>();
}

public enum PolicyType
{
    Motor,
    Property,
    Liability,
    Comprehensive
}
