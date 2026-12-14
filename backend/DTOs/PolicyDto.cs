namespace ClaimsWorkbench.Api.DTOs;

public class PolicyDto
{
    public int Id { get; set; }
    public string PolicyNumber { get; set; } = string.Empty;
    public string PolicyHolderName { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public DateTime EffectiveDate { get; set; }
    public DateTime ExpirationDate { get; set; }
    public decimal CoverageLimit { get; set; }
    public string Market { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int ClaimCount { get; set; }
}

public class CreatePolicyDto
{
    public string PolicyNumber { get; set; } = string.Empty;
    public string PolicyHolderName { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public DateTime EffectiveDate { get; set; }
    public DateTime ExpirationDate { get; set; }
    public decimal CoverageLimit { get; set; }
    public string Market { get; set; } = string.Empty;
}

public class UpdatePolicyDto
{
    public string? PolicyHolderName { get; set; }
    public DateTime? ExpirationDate { get; set; }
    public decimal? CoverageLimit { get; set; }
    public bool? IsActive { get; set; }
}
