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

    // Valid status transitions
    private static readonly Dictionary<ClaimStatus, ClaimStatus[]> ValidTransitions = new()
    {
        [ClaimStatus.Submitted] = new[] { ClaimStatus.UnderReview, ClaimStatus.Rejected },
        [ClaimStatus.UnderReview] = new[] { ClaimStatus.Investigation, ClaimStatus.Approved, ClaimStatus.Rejected },
        [ClaimStatus.Investigation] = new[] { ClaimStatus.Approved, ClaimStatus.Rejected },
        [ClaimStatus.Approved] = new[] { ClaimStatus.Settled },
        [ClaimStatus.Settled] = new[] { ClaimStatus.Closed },
        [ClaimStatus.Rejected] = new[] { ClaimStatus.Submitted },
        [ClaimStatus.Closed] = new[] { ClaimStatus.Submitted }
    };

    public ClaimsController(ClaimsDbContext context, ILogger<ClaimsController> logger)
    {
        _context = context;
        _logger = logger;
    }

    // GET: api/claims
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ClaimDto>>> GetClaims(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? status = null,
        [FromQuery] string? assignedTo = null,
        [FromQuery] int? policyId = null,
        [FromQuery] string? type = null)
    {
        var query = _context.Claims
            .Include(c => c.Policy)
            .Include(c => c.Claimants)
            .Include(c => c.Documents)
            .AsQueryable();

        // Full-text search across multiple fields (case-insensitive)
        if (!string.IsNullOrEmpty(status))
        {
            query = query.Where(c => c.Status.ToString() == status);
        }

        if (!string.IsNullOrEmpty(assignedTo))
        {
            query = query.Where(c => c.AssignedTo.ToLower().Contains(assignedTo.Trim().ToLower()));
        }

        if (policyId.HasValue)
        {
            query = query.Where(c => c.PolicyId == policyId.Value);
        }

        if (!string.IsNullOrEmpty(type))
        {
            query = query.Where(c => c.Type.ToString() == type);
        }

        // Get total count
        var totalCount = await query.CountAsync();

        // Apply pagination
        var claims = await query
            .OrderByDescending(c => c.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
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

        Response.Headers.Append("X-Total-Count", totalCount.ToString());
        Response.Headers.Append("X-Page-Size", pageSize.ToString());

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
        // Validate policy exists and is active
        var policy = await _context.Policies.FindAsync(createDto.PolicyId);
        if (policy == null)
        {
            return BadRequest("Policy not found");
        }

        if (!policy.IsActive)
        {
            return BadRequest("Cannot file claim against inactive policy");
        }

        // Policy expiration validation
        if (policy.ExpirationDate < DateTime.Now)
        {
            return BadRequest("Cannot file claim against expired policy");
        }

        // Incident date validation - cannot be in future
        if (createDto.IncidentDate > DateTime.Now)
        {
            return BadRequest("Incident date cannot be in the future");
        }

        // Incident date must be within policy period
        if (createDto.IncidentDate < policy.EffectiveDate)
        {
            return BadRequest("Incident date is before policy effective date");
        }

        if (createDto.IncidentDate > policy.ExpirationDate)
        {
            return BadRequest("Incident date is after policy expiration date");
        }

        // Reported date validation
        if (createDto.IncidentDate > createDto.ReportedDate)
        {
            return BadRequest("Reported date cannot be before incident date");
        }

        // Financial validation - estimated loss cannot exceed coverage
        if (createDto.EstimatedLoss > policy.CoverageLimit)
        {
            return BadRequest($"Estimated loss exceeds policy coverage limit of ${policy.CoverageLimit:N2}");
        }

        var claim = new Claim
        {
            ClaimNumber = GenerateClaimNumber(),
            PolicyId = createDto.PolicyId,
            Status = ClaimStatus.Submitted,
            Type = Enum.Parse<ClaimType>(createDto.Type),
            IncidentDate = createDto.IncidentDate,
            ReportedDate = createDto.ReportedDate,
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
        var claim = await _context.Claims
            .Include(c => c.Policy)
            .FirstOrDefaultAsync(c => c.Id == id);
        
        if (claim == null)
        {
            return NotFound();
        }

        var oldStatus = claim.Status;

        // Status transition validation
        if (!string.IsNullOrEmpty(updateDto.Status))
        {
            var newStatus = Enum.Parse<ClaimStatus>(updateDto.Status);
            
            // Skip validation if status hasn't changed
            if (newStatus != oldStatus)
            {
                if (!ValidTransitions.ContainsKey(oldStatus) || 
                    !ValidTransitions[oldStatus].Contains(newStatus))
                {
                    return BadRequest($"Invalid status transition from {oldStatus} to {newStatus}");
                }
            }
            
            claim.Status = newStatus;
        }

        if (!string.IsNullOrEmpty(updateDto.Description))
        {
            claim.Description = updateDto.Description;
        }

        // Financial validation - estimated loss
        if (updateDto.EstimatedLoss.HasValue)
        {
            if (updateDto.EstimatedLoss.Value < 0)
            {
                return BadRequest("Estimated loss cannot be negative");
            }
            
            // Check against policy coverage limit
            if (claim.Policy != null && updateDto.EstimatedLoss.Value > claim.Policy.CoverageLimit)
            {
                return BadRequest($"Estimated loss exceeds policy coverage limit of ${claim.Policy.CoverageLimit:N2}");
            }
            
            claim.EstimatedLoss = updateDto.EstimatedLoss.Value;
        }

        // Financial validation - reserved amount
        if (updateDto.ReservedAmount.HasValue)
        {
            if (updateDto.ReservedAmount.Value < 0)
            {
                return BadRequest("Reserved amount cannot be negative");
            }
            
            // Reserved amount should not exceed estimated loss
            var estimatedLoss = updateDto.EstimatedLoss ?? claim.EstimatedLoss;
            if (updateDto.ReservedAmount.Value > estimatedLoss)
            {
                return BadRequest("Reserved amount cannot exceed estimated loss");
            }
            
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
        return $"CLM-{Guid.NewGuid().ToString("N").ToUpper()}";
    }

    private readonly long MaxFileSize = 10 * 1024 * 1024; // 10MB per file
    private readonly long MaxTotalSizePerClaim = 50 * 1024 * 1024; // 50MB total per claim
    private readonly string[] AllowedFileTypes = { 
        ".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx", ".xls", ".xlsx", 
        ".txt", ".zip", ".rar", ".tiff", ".bmp", ".gif" 
    };

    [HttpPost("{id}/documents")]
    public async Task<IActionResult> UploadDocument(int id, IFormFile file, string? description, string type = "Other")
    {
        var claim = await _context.Claims.FindAsync(id);
        if (claim == null)
        {
            return NotFound("Claim not found");
        }

        // Validate file size
        if (file.Length > MaxFileSize)
        {
            return BadRequest($"File size exceeds maximum limit of {MaxFileSize / (1024 * 1024)}MB");
        }

        // Validate file type
        var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedFileTypes.Contains(fileExtension))
        {
            return BadRequest($"File type {fileExtension} is not allowed. Allowed types: {string.Join(", ", AllowedFileTypes)}");
        }

        // Check total size per claim
        var existingDocuments = await _context.Documents.Where(d => d.ClaimId == id).ToListAsync();
        var currentTotalSize = existingDocuments.Sum(d => d.FileSize);
        if (currentTotalSize + file.Length > MaxTotalSizePerClaim)
        {
            return BadRequest($"Total file size for this claim would exceed {MaxTotalSizePerClaim / (1024 * 1024)}MB");
        }

        // Create uploads directory if it doesn't exist
        var uploadsPath = Path.Combine(Directory.GetCurrentDirectory(), "uploads");
        if (!Directory.Exists(uploadsPath))
        {
            Directory.CreateDirectory(uploadsPath);
        }

        // Generate unique filename
        var uniqueFileName = $"{Guid.NewGuid()}{fileExtension}";
        var filePath = Path.Combine(uploadsPath, uniqueFileName);

        // Save file
        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Create document record
        var document = new Document
        {
            ClaimId = id,
            FileName = file.FileName,
            FileType = fileExtension,
            FileSize = file.Length,
            FilePath = filePath,
            Description = description,
            Type = Enum.TryParse<DocumentType>(type, true, out var docType) ? docType : DocumentType.Other,
            UploadedAt = DateTime.UtcNow,
            UploadedBy = "System" // In production, this would be the authenticated user
        };

        _context.Documents.Add(document);
        await _context.SaveChangesAsync();

        return Ok(document);
    }

    [HttpGet("{id}/documents")]
    public async Task<IActionResult> GetDocuments(int id)
    {
        var claim = await _context.Claims.FindAsync(id);
        if (claim == null)
        {
            return NotFound("Claim not found");
        }

        var documents = await _context.Documents
            .Where(d => d.ClaimId == id)
            .OrderByDescending(d => d.UploadedAt)
            .ToListAsync();

        return Ok(documents);
    }

    [HttpGet("documents/{id}/download")]
    public async Task<IActionResult> DownloadDocument(int id)
    {
        var document = await _context.Documents.FindAsync(id);
        if (document == null || document.FilePath == null)
        {
            return NotFound("Document not found");
        }

        if (!System.IO.File.Exists(document.FilePath))
        {
            return NotFound("File not found on server");
        }

        var fileBytes = await System.IO.File.ReadAllBytesAsync(document.FilePath);
        var contentType = GetContentType(document.FileType);
        
        return File(fileBytes, contentType, document.FileName);
    }

    [HttpDelete("documents/{id}")]
    public async Task<IActionResult> DeleteDocument(int id)
    {
        var document = await _context.Documents.FindAsync(id);
        if (document == null)
        {
            return NotFound("Document not found");
        }

        // Delete file from disk
        if (!string.IsNullOrEmpty(document.FilePath) && System.IO.File.Exists(document.FilePath))
        {
            System.IO.File.Delete(document.FilePath);
        }

        _context.Documents.Remove(document);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private string GetContentType(string fileExtension)
    {
        return fileExtension.ToLowerInvariant() switch
        {
            ".pdf" => "application/pdf",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".png" => "image/png",
            ".doc" => "application/msword",
            ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ".xls" => "application/vnd.ms-excel",
            ".xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            ".txt" => "text/plain",
            ".zip" => "application/zip",
            ".rar" => "application/vnd.rar",
            ".tiff" or ".tif" => "image/tiff",
            ".bmp" => "image/bmp",
            ".gif" => "image/gif",
            _ => "application/octet-stream"
        };
    }
}
