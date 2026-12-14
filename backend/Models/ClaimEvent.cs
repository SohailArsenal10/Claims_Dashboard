namespace ClaimsWorkbench.Api.Models;

public class ClaimEvent
{
    public int Id { get; set; }
    public int ClaimId { get; set; }
    public Claim? Claim { get; set; }
    public EventType Type { get; set; }
    public string Description { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public string CreatedBy { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum EventType
{
    ClaimSubmitted,
    StatusChanged,
    DocumentAttached,
    InvestigationStarted,
    InvestigationCompleted,
    ApprovalRequested,
    Approved,
    Rejected,
    Settled,
    Closed,
    NoteAdded,
    CommunicationLogged
}
