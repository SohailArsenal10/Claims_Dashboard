namespace ClaimsWorkbench.Api.Models;

public class Document
{
    public int Id { get; set; }
    public int ClaimId { get; set; }
    public Claim? Claim { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string FileType { get; set; } = string.Empty;
    public long FileSize { get; set; }
    public string? FilePath { get; set; } // For local storage
    public string? Description { get; set; }
    public DocumentType Type { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public string UploadedBy { get; set; } = string.Empty;
}

public enum DocumentType
{
    PoliceReport,
    Photo,
    Estimate,
    Invoice,
    MedicalReport,
    Correspondence,
    Contract,
    Other
}
