using System.ComponentModel.DataAnnotations;

namespace ClaimsWorkbench.Api.Models;

public class Claim
{
    public int Id { get; set; }
    public string ClaimNumber { get; set; } = string.Empty;
    public int PolicyId { get; set; }
    public Policy? Policy { get; set; }
    public ClaimStatus Status { get; set; } = ClaimStatus.Submitted;
    public ClaimType Type { get; set; }
    
    [Required(ErrorMessage = "Incident date is required")]
    public DateTime IncidentDate { get; set; }
    
    [Required(ErrorMessage = "Reported date is required")]
    public DateTime ReportedDate { get; set; }
    
    [Required(ErrorMessage = "Description is required")]
    [StringLength(1000, ErrorMessage = "Description cannot exceed 1000 characters")]
    public string Description { get; set; } = string.Empty;
    
    [Range(0, double.MaxValue, ErrorMessage = "Estimated loss cannot be negative")]
    public decimal EstimatedLoss { get; set; }
    
    [Range(0, double.MaxValue, ErrorMessage = "Reserved amount cannot be negative")]
    public decimal? ReservedAmount { get; set; }
    
    [Required(ErrorMessage = "Assigned to is required")]
    [StringLength(100, ErrorMessage = "Assigned to cannot exceed 100 characters")]
    public string AssignedTo { get; set; } = string.Empty;
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public ICollection<Claimant> Claimants { get; set; } = new List<Claimant>();
    public ICollection<ClaimEvent> Events { get; set; } = new List<ClaimEvent>();
    public ICollection<Document> Documents { get; set; } = new List<Document>();
}

public enum ClaimStatus
{
    Submitted,
    UnderReview,
    Investigation,
    Approved,
    Rejected,
    Settled,
    Closed
}

public enum ClaimType
{
    Motor,
    Property,
    Liability,
    Other
}
