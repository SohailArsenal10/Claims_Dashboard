namespace ClaimsWorkbench.Api.Models;

public class Claim
{
    public int Id { get; set; }
    public string ClaimNumber { get; set; } = string.Empty;
    public int PolicyId { get; set; }
    public Policy? Policy { get; set; }
    public ClaimStatus Status { get; set; } = ClaimStatus.Submitted;
    public ClaimType Type { get; set; }
    public DateTime IncidentDate { get; set; }
    public DateTime ReportedDate { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal EstimatedLoss { get; set; }
    public decimal? ReservedAmount { get; set; }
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
