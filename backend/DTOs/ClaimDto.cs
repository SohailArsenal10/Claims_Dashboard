namespace ClaimsWorkbench.Api.DTOs;

public class ClaimDto
{
    public int Id { get; set; }
    public string ClaimNumber { get; set; } = string.Empty;
    public int PolicyId { get; set; }
    public string PolicyNumber { get; set; } = string.Empty;
    public string PolicyHolderName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public DateTime IncidentDate { get; set; }
    public DateTime ReportedDate { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal EstimatedLoss { get; set; }
    public decimal? ReservedAmount { get; set; }
    public string AssignedTo { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int ClaimantCount { get; set; }
    public int DocumentCount { get; set; }
}

public class CreateClaimDto
{
    public int PolicyId { get; set; }
    public string Type { get; set; } = string.Empty;
    public DateTime IncidentDate { get; set; }
    public DateTime ReportedDate { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal EstimatedLoss { get; set; }
    public string AssignedTo { get; set; } = string.Empty;
    public List<CreateClaimantDto>? Claimants { get; set; }
}

public class UpdateClaimDto
{
    public string? Status { get; set; }
    public string? Description { get; set; }
    public decimal? EstimatedLoss { get; set; }
    public decimal? ReservedAmount { get; set; }
    public string? AssignedTo { get; set; }
}

public class CreateClaimantDto
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
}
