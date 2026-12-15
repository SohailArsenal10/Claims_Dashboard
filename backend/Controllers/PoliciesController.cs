using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ClaimsWorkbench.Api.Data;
using ClaimsWorkbench.Api.Models;
using ClaimsWorkbench.Api.DTOs;

namespace ClaimsWorkbench.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PoliciesController : ControllerBase
{
    private readonly ClaimsDbContext _context;
    private readonly ILogger<PoliciesController> _logger;

    public PoliciesController(ClaimsDbContext context, ILogger<PoliciesController> logger)
    {
        _context = context;
        _logger = logger;
    }

    // GET: api/policies
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PolicyDto>>> GetPolicies(
        [FromQuery] string? market = null,
        [FromQuery] bool? isActive = null)
    {
        var query = _context.Policies
            .Include(p => p.Claims)
            .AsQueryable();

        if (!string.IsNullOrEmpty(market))
        {
            query = query.Where(p => p.Market == market);
        }

        if (isActive.HasValue)
        {
            query = query.Where(p => p.IsActive == isActive.Value);
        }

        var policies = await query
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        var policyDtos = policies.Select(p => new PolicyDto
        {
            Id = p.Id,
            PolicyNumber = p.PolicyNumber,
            PolicyHolderName = p.PolicyHolderName,
            Type = p.Type.ToString(),
            EffectiveDate = p.EffectiveDate,
            ExpirationDate = p.ExpirationDate,
            CoverageLimit = p.CoverageLimit,
            Market = p.Market,
            IsActive = p.IsActive,
            CreatedAt = p.CreatedAt,
            UpdatedAt = p.UpdatedAt,
            ClaimCount = p.Claims.Count
        });

        return Ok(policyDtos);
    }

    // GET: api/policies/5
    [HttpGet("{id}")]
    public async Task<ActionResult<PolicyDto>> GetPolicy(int id)
    {
        var policy = await _context.Policies
            .Include(p => p.Claims)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (policy == null)
        {
            return NotFound();
        }

        var policyDto = new PolicyDto
        {
            Id = policy.Id,
            PolicyNumber = policy.PolicyNumber,
            PolicyHolderName = policy.PolicyHolderName,
            Type = policy.Type.ToString(),
            EffectiveDate = policy.EffectiveDate,
            ExpirationDate = policy.ExpirationDate,
            CoverageLimit = policy.CoverageLimit,
            Market = policy.Market,
            IsActive = policy.IsActive,
            CreatedAt = policy.CreatedAt,
            UpdatedAt = policy.UpdatedAt,
            ClaimCount = policy.Claims.Count
        };

        return Ok(policyDto);
    }

    // POST: api/policies
    [HttpPost]
    public async Task<ActionResult<PolicyDto>> CreatePolicy(CreatePolicyDto createDto)
    {
        // Check if policy number already exists
        if (await _context.Policies.AnyAsync(p => p.PolicyNumber == createDto.PolicyNumber))
        {
            return BadRequest("Policy number already exists");
        }

        var policy = new Policy
        {
            PolicyNumber = createDto.PolicyNumber,
            PolicyHolderName = createDto.PolicyHolderName,
            Type = Enum.Parse<PolicyType>(createDto.Type),
            EffectiveDate = createDto.EffectiveDate,
            ExpirationDate = createDto.ExpirationDate,
            CoverageLimit = createDto.CoverageLimit,
            Market = createDto.Market,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Policies.Add(policy);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Policy created with ID: {PolicyId}", policy.Id);

        var policyDto = new PolicyDto
        {
            Id = policy.Id,
            PolicyNumber = policy.PolicyNumber,
            PolicyHolderName = policy.PolicyHolderName,
            Type = policy.Type.ToString(),
            EffectiveDate = policy.EffectiveDate,
            ExpirationDate = policy.ExpirationDate,
            CoverageLimit = policy.CoverageLimit,
            Market = policy.Market,
            IsActive = policy.IsActive,
            CreatedAt = policy.CreatedAt,
            UpdatedAt = policy.UpdatedAt,
            ClaimCount = 0
        };

        return CreatedAtAction(nameof(GetPolicy), new { id = policy.Id }, policyDto);
    }

    // PUT: api/policies/5
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdatePolicy(int id, UpdatePolicyDto updateDto)
    {
        var policy = await _context.Policies.FindAsync(id);
        if (policy == null)
        {
            return NotFound();
        }

        if (!string.IsNullOrEmpty(updateDto.PolicyHolderName))
        {
            policy.PolicyHolderName = updateDto.PolicyHolderName;
        }

        if (updateDto.ExpirationDate.HasValue)
        {
            policy.ExpirationDate = updateDto.ExpirationDate.Value;
        }

        if (updateDto.CoverageLimit.HasValue)
        {
            policy.CoverageLimit = updateDto.CoverageLimit.Value;
        }

        if (updateDto.IsActive.HasValue)
        {
            policy.IsActive = updateDto.IsActive.Value;
        }

        policy.UpdatedAt = DateTime.UtcNow;

        try
        {
            await _context.SaveChangesAsync();
            _logger.LogInformation("Policy updated with ID: {PolicyId}", id);
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!PolicyExists(id))
            {
                return NotFound();
            }
            throw;
        }

        return NoContent();
    }

    // DELETE: api/policies/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeletePolicy(int id)
    {
        var policy = await _context.Policies.FindAsync(id);
        if (policy == null)
        {
            return NotFound();
        }

        // Soft-delete: mark as inactive instead of deleting
        if (await _context.Claims.AnyAsync(c => c.PolicyId == id))
        {
            policy.IsActive = false;
            policy.DeletedAt = DateTime.UtcNow;
            policy.DeletedBy = "System"; // In production, use authenticated user
            policy.UpdatedAt = DateTime.UtcNow;
            
            await _context.SaveChangesAsync();
            
            _logger.LogInformation("Policy marked as inactive with ID: {PolicyId}. Scheduled for permanent deletion in 30 days.", id);
            
            return Ok(new
            {
                message = "Policy marked as inactive. Scheduled for permanent deletion in 30 days.",
                scheduledDeletionDate = policy.DeletedAt?.AddDays(30),
                note = "In production, a cron job would send email notifications 48 hours before permanent deletion."
            });
        }
        else
        {
            // No claims - can hard delete
            _context.Policies.Remove(policy);
            await _context.SaveChangesAsync();
            
            _logger.LogInformation("Policy deleted with ID: {PolicyId}", id);
            
            return NoContent();
        }
    }

    private bool PolicyExists(int id)
    {
        return _context.Policies.Any(e => e.Id == id);
    }
}
