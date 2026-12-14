using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ClaimsWorkbench.Api.Data;
using ClaimsWorkbench.Api.Models;
using ClaimsWorkbench.Api.DTOs;

namespace ClaimsWorkbench.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ClaimsController : ControllerBase
{
    private readonly ClaimsDbContext _context;
    private readonly ILogger<ClaimsController> _logger;

    public ClaimsController(ClaimsDbContext context, ILogger<ClaimsController> logger)
    {
        _context = context;
        _logger = logger;
    }

    // GET: api/claims
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ClaimDto>>> GetClaims(
        [FromQuery] string? status = null,
        [FromQuery] string? assignedTo = null,
        [FromQuery] int? policyId = null)
    {
        var query = _context.Claims
            .Include(c => c.Policy)
            .Include(c => c.Claimants)
            .Include(c => c.Documents)
            .AsQueryable();

        if (!string.IsNullOrEmpty(status))
        {
            query = query.Where(c => c.Status.ToString() == status);
        }

        if (!string.IsNullOrEmpty(assignedTo))
        {
            query = query.Where(c => c.AssignedTo == assignedTo);
        }

        if (policyId.HasValue)
        {
            query = query.Where(c => c.PolicyId == policyId.Value);
        }

        var claims = await query
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        var claimDtos = claims.Select(c => new ClaimDto
        {
            Id = c.Id,
            ClaimNumber = c.ClaimNumber,
            PolicyId = c.PolicyId,
            PolicyNumber = c.Policy?.PolicyNumber ?? string.Empty,
            PolicyHolderName = c.Policy?.PolicyHolderName ?? string.Empty,
            Status = c.Status.ToString(),
            Type = c.Type.ToString(),
            IncidentDate = c.IncidentDate,
            ReportedDate = c.ReportedDate,
            Description = c.Description,
            EstimatedLoss = c.EstimatedLoss,
            ReservedAmount = c.ReservedAmount,
            AssignedTo = c.AssignedTo,
            CreatedAt = c.CreatedAt,
            UpdatedAt = c.UpdatedAt,
            ClaimantCount = c.Claimants.Count,
            DocumentCount = c.Documents.Count
        });

        return Ok(claimDtos);
    }

    // GET: api/claims/5
    [HttpGet("{id}")]
    public async Task<ActionResult<ClaimDto>> GetClaim(int id)
    {
        var claim = await _context.Claims
            .Include(c => c.Policy)
            .Include(c => c.Claimants)
            .Include(c => c.Documents)
            .Include(c => c.Events)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (claim == null)
        {
            return NotFound();
        }

        var claimDto = new ClaimDto
        {
            Id = claim.Id,
            ClaimNumber = claim.ClaimNumber,
            PolicyId = claim.PolicyId,
            PolicyNumber = claim.Policy?.PolicyNumber ?? string.Empty,
            PolicyHolderName = claim.Policy?.PolicyHolderName ?? string.Empty,
            Status = claim.Status.ToString(),
            Type = claim.Type.ToString(),
            IncidentDate = claim.IncidentDate,
            ReportedDate = claim.ReportedDate,
            Description = claim.Description,
            EstimatedLoss = claim.EstimatedLoss,
            ReservedAmount = claim.ReservedAmount,
            AssignedTo = claim.AssignedTo,
            CreatedAt = claim.CreatedAt,
            UpdatedAt = claim.UpdatedAt,
            ClaimantCount = claim.Claimants.Count,
            DocumentCount = claim.Documents.Count
        };

        return Ok(claimDto);
    }

    // POST: api/claims
    [HttpPost]
    public async Task<ActionResult<ClaimDto>> CreateClaim(CreateClaimDto createDto)
    {
        // Validate policy exists
        var policy = await _context.Policies.FindAsync(createDto.PolicyId);
        if (policy == null)
        {
            return BadRequest("Policy not found");
        }

        var claim = new Claim
        {
            ClaimNumber = GenerateClaimNumber(),
            PolicyId = createDto.PolicyId,
            Status = ClaimStatus.Submitted,
            Type = Enum.Parse<ClaimType>(createDto.Type),
            IncidentDate = createDto.IncidentDate,
            ReportedDate = DateTime.UtcNow,
            Description = createDto.Description,
            EstimatedLoss = createDto.EstimatedLoss,
            AssignedTo = createDto.AssignedTo,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // Add claimants if provided
        if (createDto.Claimants != null && createDto.Claimants.Any())
        {
            foreach (var claimantDto in createDto.Claimants)
            {
                claim.Claimants.Add(new Claimant
                {
                    FirstName = claimantDto.FirstName,
                    LastName = claimantDto.LastName,
                    Email = claimantDto.Email,
                    Phone = claimantDto.Phone,
                    Role = Enum.Parse<ClaimantRole>(claimantDto.Role),
                    Address = claimantDto.Address,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        // Add initial event
        claim.Events.Add(new ClaimEvent
        {
            Type = EventType.ClaimSubmitted,
            Description = "Claim submitted",
            CreatedBy = createDto.AssignedTo,
            CreatedAt = DateTime.UtcNow
        });

        _context.Claims.Add(claim);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Claim created with ID: {ClaimId}", claim.Id);

        var claimDto = new ClaimDto
        {
            Id = claim.Id,
            ClaimNumber = claim.ClaimNumber,
            PolicyId = claim.PolicyId,
            PolicyNumber = policy.PolicyNumber,
            PolicyHolderName = policy.PolicyHolderName,
            Status = claim.Status.ToString(),
            Type = claim.Type.ToString(),
            IncidentDate = claim.IncidentDate,
            ReportedDate = claim.ReportedDate,
            Description = claim.Description,
            EstimatedLoss = claim.EstimatedLoss,
            ReservedAmount = claim.ReservedAmount,
            AssignedTo = claim.AssignedTo,
            CreatedAt = claim.CreatedAt,
            UpdatedAt = claim.UpdatedAt,
            ClaimantCount = claim.Claimants.Count,
            DocumentCount = claim.Documents.Count
        };

        return CreatedAtAction(nameof(GetClaim), new { id = claim.Id }, claimDto);
    }

    // PUT: api/claims/5
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateClaim(int id, UpdateClaimDto updateDto)
    {
        var claim = await _context.Claims.FindAsync(id);
        if (claim == null)
        {
            return NotFound();
        }

        var oldStatus = claim.Status;

        if (!string.IsNullOrEmpty(updateDto.Status))
        {
            claim.Status = Enum.Parse<ClaimStatus>(updateDto.Status);
        }

        if (!string.IsNullOrEmpty(updateDto.Description))
        {
            claim.Description = updateDto.Description;
        }

        if (updateDto.EstimatedLoss.HasValue)
        {
            claim.EstimatedLoss = updateDto.EstimatedLoss.Value;
        }

        if (updateDto.ReservedAmount.HasValue)
        {
            claim.ReservedAmount = updateDto.ReservedAmount.Value;
        }

        if (!string.IsNullOrEmpty(updateDto.AssignedTo))
        {
            claim.AssignedTo = updateDto.AssignedTo;
        }

        claim.UpdatedAt = DateTime.UtcNow;

        // Add status change event if status changed
        if (oldStatus != claim.Status)
        {
            claim.Events.Add(new ClaimEvent
            {
                Type = EventType.StatusChanged,
                Description = $"Status changed from {oldStatus} to {claim.Status}",
                CreatedBy = updateDto.AssignedTo ?? "System",
                CreatedAt = DateTime.UtcNow
            });
        }

        try
        {
            await _context.SaveChangesAsync();
            _logger.LogInformation("Claim updated with ID: {ClaimId}", id);
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!ClaimExists(id))
            {
                return NotFound();
            }
            throw;
        }

        return NoContent();
    }

    // DELETE: api/claims/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteClaim(int id)
    {
        var claim = await _context.Claims.FindAsync(id);
        if (claim == null)
        {
            return NotFound();
        }

        _context.Claims.Remove(claim);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Claim deleted with ID: {ClaimId}", id);

        return NoContent();
    }

    private bool ClaimExists(int id)
    {
        return _context.Claims.Any(e => e.Id == id);
    }

    private string GenerateClaimNumber()
    {
        return $"CLM-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
    }
}
