# Edge Cases & Design Decisions

This document outlines edge cases, design decisions, and production considerations for the Claims Workbench application.

---

## 1. Policy Expiration Validation

**Current Implementation:**
- No validation - claims can be created against expired policies

**Edge Case:**
- User tries to file a claim against an expired policy
- Insurance policies have expiration dates and should only accept claims during active period

**Production Implementation:**
```csharp
// Validate policy is active and not expired
if (policy.ExpirationDate < DateTime.Now)
{
    return BadRequest("Cannot file claim against expired policy");
}

// Optional: Add grace period (e.g., 30 days after expiration)
var gracePeriod = policy.ExpirationDate.AddDays(30);
if (DateTime.Now > gracePeriod)
{
    return BadRequest("Policy is expired and beyond grace period");
}
```

**Business Rules to Consider:**
- Claim incident date must be within policy effective period
- Claim reported date should be within reasonable time after incident
- Grace period configuration (business-specific)
- Notification to policy holder before expiration

---

## 2. Status Transition Rules

**Current Implementation:**
- Any status can transition to any other status
- No workflow enforcement

**Edge Case:**
- User changes status from "Closed" back to "Submitted"
- User changes status from "Approved" to "Rejected" without reversal process
- User skips workflow steps (Submitted → Approved without review)

**Production Implementation:**
```csharp
// Define valid transitions
private static readonly Dictionary<ClaimStatus, ClaimStatus[]> ValidTransitions = new()
{
    [ClaimStatus.Submitted] = new[] { ClaimStatus.UnderReview, ClaimStatus.Rejected },
    [ClaimStatus.UnderReview] = new[] { ClaimStatus.Investigation, ClaimStatus.Approved, ClaimStatus.Rejected },
    [ClaimStatus.Investigation] = new[] { ClaimStatus.Approved, ClaimStatus.Rejected },
    [ClaimStatus.Approved] = new[] { ClaimStatus.Settled },
    [ClaimStatus.Settled] = new[] { ClaimStatus.Closed },
    [ClaimStatus.Rejected] = new[] { ClaimStatus.Submitted }, // With reversal justification
    [ClaimStatus.Closed] = new[] { ClaimStatus.Submitted }, // With re-opening justification
};

// Validate transition
if (!ValidTransitions.ContainsKey(oldStatus) || 
    !ValidTransitions[oldStatus].Contains(newStatus))
{
    return BadRequest($"Invalid status transition from {oldStatus} to {newStatus}");
}
```

**Business Rules to Consider:**
- State machine should be configuration-driven, not hardcoded
- Some transitions may require approval (e.g., reopening closed claim)
- Some transitions may require justification (rejection, reversal)
- Audit trail for all status changes
- Role-based permissions for certain transitions

---

## 3. Data Validation - Future Dates

**Current Implementation:**
- No validation - incident date can be in the future
- No validation - reported date can be in the future

**Edge Case:**
- User sets incident date to tomorrow
- User sets reported date before incident date
- User sets incident date before policy effective date

**Production Implementation:**
```csharp
// Incident date cannot be in future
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

// Reported date should be after or on incident date
if (createDto.ReportedDate < createDto.IncidentDate)
{
    return BadRequest("Reported date cannot be before incident date");
}

// Reported date should be reasonable (e.g., within 1 year of incident)
var maxReportingDelay = TimeSpan.FromDays(365);
if (createDto.ReportedDate - createDto.IncidentDate > maxReportingDelay)
{
    return BadRequest("Claim reported too late - please contact support");
}
```

**Business Rules to Consider:**
- Maximum reporting delay (business-specific)
- Exceptions for delayed reporting (e.g., medical reasons)
- Validation on update operations as well
- Server-side and client-side validation

---

## 4. Policy Deletion with Claims

**Current Implementation:**
- Cannot delete policy if it has associated claims
- Hard delete (permanent removal)

**Edge Case:**
- User tries to delete policy with claims
- Historical data needs to be preserved for audit
- Policy might need to be reactivated later

**Production Implementation:**
```csharp
// Soft-delete approach
if (await _context.Claims.AnyAsync(c => c.PolicyId == id))
{
    // Mark as inactive instead of deleting
    policy.IsActive = false;
    policy.DeletedAt = DateTime.UtcNow;
    policy.DeletedBy = currentUser;
    await _context.SaveChangesAsync();
    
    // Trigger notification for permanent deletion
    _schedulePolicyDeletionNotification(id, TimeSpan.FromDays(30));
    
    return Ok("Policy marked as inactive. Scheduled for permanent deletion in 30 days.");
}

// Cron job for permanent deletion
public async Task CleanupInactivePolicies()
{
    var cutoffDate = DateTime.UtcNow.AddDays(-30);
    var policiesToDelete = await _context.Policies
        .Where(p => !p.IsActive && p.DeletedAt < cutoffDate)
        .ToListAsync();
    
    foreach (var policy in policiesToDelete)
    {
        // Send notification 48 hours before deletion
        if (policy.DeletedAt.AddDays(28) < DateTime.UtcNow)
        {
            await _sendDeletionWarningEmail(policy);
        }
        
        // Permanent deletion after 30 days
        if (policy.DeletedAt.AddDays(30) < DateTime.UtcNow)
        {
            _context.Policies.Remove(policy);
        }
    }
    
    await _context.SaveChangesAsync();
}
```

**Business Rules to Consider:**
- Soft-delete period configuration (30 days default)
- Notification timing (48 hours before deletion)
- Re-activation capability before permanent deletion
- Audit trail for all deletion operations
- Data retention policies (regulatory requirements)

---

## 5. Claim Number Uniqueness

**Current Implementation:**
```csharp
private string GenerateClaimNumber()
{
    return $"CLM-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
}
```

**Edge Case:**
- Race condition: two claims created at same second could get same random number
- Collision probability: 1 in 9000 per second
- Human-readable but not collision-proof

**Production Implementation:**
```csharp
// Option 1: GUID-based (most robust)
private string GenerateClaimNumber()
{
    return $"CLM-{Guid.NewGuid().ToString("N").ToUpper()}";
}
// Example: CLM-A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6

// Option 2: Database sequence
// In DbContext:
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.Sequence("ClaimNumberSeq")
        .StartsAt(100000)
        .IncrementsBy(1);
}

// In controller:
private string GenerateClaimNumber()
{
    var nextId = await _context.Database.SqlQueryRaw<int>(
        "SELECT nextval('ClaimNumberSeq')").SingleAsync();
    return $"CLM-{DateTime.UtcNow:yyyyMMdd}-{nextId:D6}";
}

// Option 3: Unique constraint with retry
private string GenerateClaimNumber()
{
    int maxRetries = 5;
    for (int i = 0; i < maxRetries; i++)
    {
        var claimNumber = $"CLM-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}";
        if (!await _context.Claims.AnyAsync(c => c.ClaimNumber == claimNumber))
        {
            return claimNumber;
        }
    }
    throw new InvalidOperationException("Failed to generate unique claim number");
}
```

**Business Rules to Consider:**
- GUID is most robust but less human-readable
- Database sequence is predictable and collision-free
- Retry with unique constraint is simple but has retry overhead
- Format should be consistent with business requirements

---

## 6. Financial Validation

**Current Implementation:**
- No validation - estimated loss can be negative
- No validation - estimated loss can exceed policy coverage
- No validation - reserved amount can exceed estimated loss

**Edge Case:**
- User enters negative estimated loss
- User enters estimated loss of $999,999,999
- User reserves more than estimated loss
- User sets reserved amount without estimated loss

**Production Implementation:**
```csharp
// Validation on create
if (createDto.EstimatedLoss < 0)
{
    return BadRequest("Estimated loss cannot be negative");
}

if (createDto.EstimatedLoss > policy.CoverageLimit)
{
    return BadRequest($"Estimated loss exceeds policy coverage limit of ${policy.CoverageLimit:N2}");
}

// Validation on update
if (updateDto.EstimatedLoss.HasValue && updateDto.EstimatedLoss.Value < 0)
{
    return BadRequest("Estimated loss cannot be negative");
}

if (updateDto.ReservedAmount.HasValue)
{
    if (updateDto.ReservedAmount.Value < 0)
    {
        return BadRequest("Reserved amount cannot be negative");
    }
    
    // Reserved amount should not exceed estimated loss
    var claim = await _context.Claims.FindAsync(id);
    var estimatedLoss = updateDto.EstimatedLoss ?? claim.EstimatedLoss;
    if (updateDto.ReservedAmount.Value > estimatedLoss)
    {
        return BadRequest("Reserved amount cannot exceed estimated loss");
    }
}

// Business rule: Reserve at least a percentage of estimated loss
if (updateDto.ReservedAmount.HasValue && updateDto.EstimatedAmount.HasValue)
{
    var minReserve = updateDto.EstimatedAmount.Value * 0.8m; // 80% minimum
    if (updateDto.ReservedAmount.Value < minReserve)
    {
        return BadRequest($"Reserved amount should be at least 80% of estimated loss (${minReserve:N2})");
    }
}
```

**Business Rules to Consider:**
- Minimum reserve percentage (e.g., 80% of estimated loss)
- Maximum reserve percentage (e.g., 100% of estimated loss)
- Approval required for reserves above certain threshold
- Currency validation (single currency vs multi-currency)
- Audit logging for all financial changes

---

## 7. Concurrent Edits (Optimistic Locking)

**Current Implementation:**
- No concurrency control - last write wins

**Edge Case:**
- Two adjusters edit the same claim simultaneously
- Last save overwrites the first without warning

**Production Implementation:**
```csharp
// Add RowVersion to Claim entity
public class Claim
{
    public byte[] RowVersion { get; set; }  // Timestamp for optimistic locking
}

// In DbContext
modelBuilder.Entity<Claim>()
    .Property(c => c.RowVersion)
    .IsRowVersion();

// In controller
public async Task<IActionResult> UpdateClaim(int id, UpdateClaimDto updateDto)
{
    var claim = await _context.Claims.FindAsync(id);
    
    // ... update fields
    
    try
    {
        await _context.SaveChangesAsync();
    }
    catch (DbUpdateConcurrencyException ex)
    {
        // Return 409 Conflict with current data
        var entry = ex.Entries.Single();
        var currentValues = (Claim)entry.CurrentValues.ToObject();
        return Conflict(new
        {
            message = "Claim was modified by another user",
            currentData = new ClaimDto { /* map current values */ }
        });
    }
}
```

**Business Rules to Consider:**
- Optimistic locking (row version) vs pessimistic locking (database locks)
- Conflict resolution strategy (last write wins, merge, manual resolution)
- Notification to users about conflicts
- Audit trail for concurrent edit attempts

---

## 8. Empty State Handling

**Current Implementation:**
- Shows "No claims found" message
- Helpful for new users

**Edge Case:**
- New user with no data
- Database is completely empty
- User doesn't know what to do first

**Production Implementation:**
```typescript
// Enhanced empty state
{claims.length === 0 && (
  <div className="text-center py-12">
    <div className="text-6xl mb-4">📋</div>
    <h3 className="text-xl font-semibold text-gray-900 mb-2">No claims yet</h3>
    <p className="text-gray-600 mb-6">Get started by creating your first claim</p>
    <button onClick={() => navigate('/claims/new')} className="...">
      Create Your First Claim
    </button>
    <button onClick={() => importSampleData()} className="...">
      Import Sample Data
    </button>
  </div>
)}
```

**Business Rules to Consider:**
- Onboarding/tutorial for new users
- Sample data import option
- Quick-start guide in empty state
- Contextual help based on user role

---

## 9. API Error Handling

**Current Implementation:**
- Basic try-catch with user-friendly error messages
- Console.error for debugging

**Edge Case:**
- Backend is down
- Network failure
- Timeout
- 500 server error

**Production Implementation:**
```typescript
// Enhanced error handling with retry logic
const fetchWithRetry = async (fn, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
    }
  }
};

// Circuit breaker pattern
class CircuitBreaker {
  private failureCount = 0;
  private lastFailureTime = 0;
  private state = 'closed'; // closed, open, half-open
  
  async execute(fn) {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > 60000) {
        this.state = 'half-open';
      } else {
        throw new Error('Circuit breaker is open');
      }
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
}
```

**Business Rules to Consider:**
- Retry logic with exponential backoff
- Circuit breaker pattern for cascading failures
- Offline support (cache data, queue operations)
- Error logging to monitoring system (Application Insights, Sentry)
- User-friendly error messages with suggested actions

---

## 10. Document Upload

**Current Implementation:**
- Document entity exists but no upload functionality

**Edge Case:**
- User uploads 100MB file
- User uploads malicious file
- User uploads unsupported file type

**Production Implementation:**
```csharp
// File upload validation
[HttpPost("claims/{id}/documents")]
public async Task<IActionResult> UploadDocument(int id, IFormFile file)
{
    // Size validation
    const long MaxFileSize = 10 * 1024 * 1024; // 10MB
    if (file.Length > MaxFileSize)
    {
        return BadRequest("File size exceeds 10MB limit");
    }
    
    // File type validation
    var allowedTypes = new[] { ".pdf", ".jpg", ".jpeg", ".png" };
    var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
    if (!allowedTypes.Contains(extension))
    {
        return BadRequest("Only PDF, JPG, and PNG files are allowed");
    }
    
    // Virus scanning (integration with antivirus service)
    var scanResult = await _antivirusService.Scan(file);
    if (!scanResult.IsClean)
    {
        return BadRequest("File contains malware");
    }
    
    // Store in cloud storage
    var storagePath = await _cloudStorage.Upload(file);
    
    // Save metadata in database
    var document = new Document
    {
        ClaimId = id,
        FileName = file.FileName,
        FileType = extension,
        FileSize = file.Length,
        FilePath = storagePath,
        UploadedBy = currentUser,
        UploadedAt = DateTime.UtcNow
    };
    
    _context.Documents.Add(document);
    await _context.SaveChangesAsync();
    
    return Ok(document);
}
```

**Business Rules to Consider:**
- File size limits (10MB default)
- Allowed file types (PDF, images, documents)
- Virus scanning integration
- Cloud storage (Azure Blob Storage, S3)
- Metadata-only storage in database
- Document versioning
- Document access permissions

---

## 11. Authentication & Authorization

**Current Implementation:**
- No authentication - anyone can access any endpoint

**Edge Case:**
- Unauthorized user tries to access claims
- Adjuster tries to access claims not assigned to them
- User tries to perform actions beyond their role

**Production Implementation:**
```csharp
// JWT Authentication
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidIssuer = configuration["Jwt:Issuer"],
            ValidAudience = configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuration["Jwt:Key"]))
        };
    });

// Role-based authorization
[HttpGet]
[Authorize(Roles = "Adjuster,Manager,Admin")]
public async Task<ActionResult<IEnumerable<ClaimDto>>> GetClaims()
{
    // Filter by user role
    var userRole = User.FindFirstValue(ClaimTypes.Role);
    var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
    
    IQueryable<Claim> query = _context.Claims;
    
    if (userRole == "Adjuster")
    {
        query = query.Where(c => c.AssignedTo == userId);
    }
    else if (userRole == "Manager")
    {
        // Manager can see claims from their team
        var teamMembers = await _userService.GetTeamMembers(userId);
        query = query.Where(c => teamMembers.Contains(c.AssignedTo));
    }
    // Admin can see all claims
    
    // ... rest of implementation
}
```

**Business Rules to Consider:**
- JWT or OAuth2 authentication
- Role-based access control (RBAC)
- Adjusters: only see claims assigned to them
- Managers: see claims from their team
- Admins: full access
- Audit logging for all user actions
- Session management and timeout

---

## 12. Pagination

**Current Implementation:**
- Returns all claims in one response
- Suitable for small datasets

**Edge Case:**
- 10,000 claims in database
- API response is huge and slow
- Frontend performance degrades

**Production Implementation:**
```csharp
[HttpGet]
public async Task<ActionResult<PagedResult<ClaimDto>>> GetClaims(
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 50)
{
    var query = _context.Claims
        .Include(c => c.Policy)
        .AsQueryable();
    
    var totalCount = await query.CountAsync();
    
    var claims = await query
        .OrderByDescending(c => c.CreatedAt)
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .ToListAsync();
    
    var claimDtos = claims.Select(c => new ClaimDto { /* ... */ });
    
    return Ok(new PagedResult<ClaimDto>
    {
        Data = claimDtos,
        TotalCount = totalCount,
        Page = page,
        PageSize = pageSize,
        TotalPages = (int)Math.Ceiling((double)totalCount / pageSize)
    });
}
```

**Business Rules to Consider:**
- Default page size (50 claims)
- Maximum page size (e.g., 500)
- Cursor-based pagination for large datasets
- Server-side filtering to reduce result set
- Caching for frequently accessed data
- Infinite scroll for better UX

---

## 13. Search & Advanced Filtering

**Current Implementation:**
- Basic filtering by status, assignedTo, policyId

**Edge Case:**
- Adjuster needs to find claim by claim number
- Manager needs to search by policy holder name
- Need date range filtering
- Need multi-select filters

**Production Implementation:**
```csharp
[HttpGet("search")]
public async Task<ActionResult<IEnumerable<ClaimDto>>> SearchClaims(
    [FromQuery] string? query = null,
    [FromQuery] string? claimNumber = null,
    [FromQuery] string? policyHolderName = null,
    [FromQuery] DateTime? fromDate = null,
    [FromQuery] DateTime? toDate = null,
    [FromQuery] List<string>? statuses = null)
{
    var dbQuery = _context.Claims
        .Include(c => c.Policy)
        .AsQueryable();
    
    // Full-text search
    if (!string.IsNullOrEmpty(query))
    {
        dbQuery = dbQuery.Where(c => 
            c.Description.Contains(query) ||
            c.ClaimNumber.Contains(query) ||
            c.Policy.PolicyHolderName.Contains(query));
    }
    
    // Specific filters
    if (!string.IsNullOrEmpty(claimNumber))
    {
        dbQuery = dbQuery.Where(c => c.ClaimNumber == claimNumber);
    }
    
    if (!string.IsNullOrEmpty(policyHolderName))
    {
        dbQuery = dbQuery.Where(c => c.Policy.PolicyHolderName.Contains(policyHolderName));
    }
    
    // Date range
    if (fromDate.HasValue)
    {
        dbQuery = dbQuery.Where(c => c.IncidentDate >= fromDate.Value);
    }
    
    if (toDate.HasValue)
    {
        dbQuery = dbQuery.Where(c => c.IncidentDate <= toDate.Value);
    }
    
    // Multi-select statuses
    if (statuses != null && statuses.Any())
    {
        dbQuery = dbQuery.Where(c => statuses.Contains(c.Status.ToString()));
    }
    
    var claims = await dbQuery.ToListAsync();
    // ... return results
}
```

**Business Rules to Consider:**
- Full-text search with Elasticsearch
- Saved filter presets
- Search history
- Search analytics
- Relevance scoring

---

## 14. Audit Trail Completeness

**Current Implementation:**
- Only logs status changes automatically
- No logging for other field changes

**Edge Case:**
- User edits description - no event logged
- User changes financial amounts - no event logged
- Need complete audit trail for compliance

**Production Implementation:**
```csharp
// Generic change logging
private void LogClaimChanges(Claim original, Claim updated, string changedBy)
{
    var changes = new List<ClaimEvent>();
    
    if (original.Description != updated.Description)
    {
        changes.Add(new ClaimEvent
        {
            Type = EventType.DescriptionChanged,
            Description = "Description updated",
            Notes = $"Previous: {original.Description}\nNew: {updated.Description}",
            CreatedBy = changedBy,
            CreatedAt = DateTime.UtcNow
        });
    }
    
    if (original.EstimatedLoss != updated.EstimatedLoss)
    {
        changes.Add(new ClaimEvent
        {
            Type = EventType.FinancialChanged,
            Description = "Estimated loss changed",
            Notes = $"Previous: {original.EstimatedLoss:C}\nNew: {updated.EstimatedLoss:C}",
            CreatedBy = changedBy,
            CreatedAt = DateTime.UtcNow
        });
    }
    
    // ... log all field changes
    
    _context.ClaimEvents.AddRange(changes);
}

// Immutable audit log
public class AuditLog
{
    public int Id { get; set; }
    public string EntityName { get; set; }
    public int EntityId { get; set; }
    public string Action { get; set; }  // CREATE, UPDATE, DELETE
    public string ChangedBy { get; set; }
    public DateTime ChangedAt { get; set; }
    public string PreviousValues { get; set; }  // JSON
    public string NewValues { get; set; }  // JSON
    public string IpAddress { get; set; }
}
```

**Business Rules to Consider:**
- Log all field changes with before/after values
- Immutable audit log (cannot be deleted)
- User ID and timestamp for all changes
- IP address logging
- GDPR-compliant data retention
- Export audit trail for compliance

---

## 15. Database Migration Strategy

**Current Implementation:**
- Uses `EnsureCreated()` - creates schema on startup
- Suitable for local development

**Edge Case:**
- Schema changes in production
- Need to migrate existing data without data loss
- Need rollback strategy if migration fails

**Production Implementation:**
```bash
# Create migration
dotnet ef migrations AddInitialCreate

# Apply migration
dotnet ef database update

# Rollback migration
dotnet ef database update PreviousMigration

# Generate SQL script for review
dotnet ef migrations script
```

**Business Rules to Consider:**
- Entity Framework Migrations
- Version-controlled migration scripts
- Run migrations as part of CI/CD pipeline
- Test migrations on staging before production
- Backup database before migration
- Rollback strategy
- Data validation after migration

---

## Summary Table

| Edge Case | Current Status | Priority | Complexity | Implementation Decision |
|-----------|---------------|----------|------------|------------------------|
| Policy Expiration Validation | ✅ Implemented | High | Low | DO - Implemented in Phase 1 |
| Status Transition Rules | ✅ Implemented | High | Medium | DO - Implemented in Phase 1 |
| Data Validation - Future Dates | ✅ Implemented | High | Low | DO - Implemented in Phase 1 |
| Policy Deletion (Soft Delete) | ✅ Implemented | Medium | Medium | DO - Implemented in Phase 1 |
| Claim Number Uniqueness | ✅ Implemented | Medium | Low | DO - Implemented in Phase 1 |
| Financial Validation | ✅ Implemented | High | Low | DO - Implemented in Phase 1 |
| API Error Handling | ✅ Implemented | Medium | High | DO - Implemented in Phase 2 |
| Empty State Handling | ✅ Implemented | Low | Low | DO - Implemented in Phase 2 |
| Document Upload | ✅ Implemented | Low | High | DO - Implemented in Phase 3 |
| Pagination | ✅ Implemented | Medium | Low | DO - Implemented in Phase 3 |
| Search & Advanced Filtering | ✅ Implemented | Medium | Medium | DO - Implemented in Phase 3 |
| Concurrent Edits | Not implemented | Medium | Medium | DONT - Not implementing (optimistic locking) |
| Authentication & Authorization | Not implemented | High | High | DONT - Not implementing (JWT, RBAC, audit logging) |
| Audit Trail Completeness | Partial (status only) | High | Medium | DONT - Not implementing (full field logging, immutable log) |
| Database Migration Strategy | Basic (EnsureCreated) | High | Medium | DONT - Not implementing (EF migrations) |
| Monitoring (Splunk/Dynatrace/Grafana) | Not implemented | High | High | DONT - Not implementing |

---

## Implementation Priority

**Phase 1 (Completed):**
1. ✅ Policy Expiration Validation
2. ✅ Status Transition Rules
3. ✅ Data Validation - Future Dates
4. ✅ Policy Deletion (Soft Delete)
5. ✅ Claim Number Uniqueness (GUID-based)
6. ✅ Financial Validation

**Phase 2 (To Implement):**
1. API Error Handling - DO:
   - Add retry logic with exponential backoff
   - Show specific error messages (network error, server error, timeout)
   - Implement circuit breaker pattern to prevent cascading failures
   - DONT: Add offline support (cache data, queue operations)
   - DONT: Add error logging to monitoring system (e.g., Application Insights)

2. Empty State Handling - DO:
   - Add onboarding/tutorial for new users
   - Provide sample data import option
   - Show a "Create your first claim" call-to-action
   - Add quick-start guide in the empty state

**Phase 3 (Not Implementing - DONT):**
1. Concurrent Edits (Optimistic Locking) - DONT
2. Authentication & Authorization - DONT
3. Audit Trail Completeness (full implementation) - DONT
4. Database Migration Strategy (EF migrations) - DONT
5. Document Upload - DONT
6. Pagination - DONT
7. Search & Advanced Filtering - DONT
8. Monitoring (Splunk, Dynatrace, Grafana) - DONT

---

## Phase 2 Implementation Details

### API Error Handling (DO)

**Current Implementation:**
- Basic try-catch with generic error messages
- Console.error for debugging
- No retry logic
- No circuit breaker

**What to Implement:**

```typescript
// Retry logic with exponential backoff
const fetchWithRetry = async (fn, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
    }
  }
};

// Circuit breaker pattern
class CircuitBreaker {
  private failureCount = 0;
  private lastFailureTime = 0;
  private state = 'closed'; // closed, open, half-open
  
  async execute(fn) {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > 60000) {
        this.state = 'half-open';
      } else {
        throw new Error('Circuit breaker is open');
      }
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
}

// Specific error messages
const getErrorMessage = (error) => {
  if (error.code === 'ERR_NETWORK') return 'Network error - please check your connection';
  if (error.response?.status === 500) return 'Server error - please try again later';
  if (error.code === 'ECONNABORTED') return 'Request timed out - please try again';
  return 'An error occurred - please try again';
};
```

**What NOT to Implement:**
- ❌ Offline support (cache data, queue operations)
- ❌ Error logging to monitoring system (Application Insights, Splunk, Dynatrace, Grafana)

---

### Empty State Handling (DO)

**Current Implementation:**
- Shows "No claims found" message
- Basic empty state handling

**What to Implement:**

```typescript
// Enhanced empty state with onboarding
{claims.length === 0 && (
  <div className="text-center py-12">
    <div className="text-6xl mb-4">📋</div>
    <h3 className="text-xl font-semibold text-gray-900 mb-2">No claims yet</h3>
    <p className="text-gray-600 mb-6">Get started by creating your first claim</p>
    
    <button onClick={() => navigate('/claims/new')} className="...">
      Create Your First Claim
    </button>
    
    <button onClick={() => importSampleData()} className="...">
      Import Sample Data
    </button>
    
    <div className="mt-8 p-4 bg-blue-50 rounded-lg">
      <h4 className="font-semibold text-blue-900 mb-2">Quick Start Guide</h4>
      <ol className="text-left text-sm text-blue-800">
        <li>Select a policy from the dropdown</li>
        <li>Enter claim details (type, date, description)</li>
        <li>Add claimants if applicable</li>
        <li>Submit to create the claim</li>
      </ol>
    </div>
  </div>
)}
```

**What to Implement:**
- ✅ Onboarding/tutorial for new users
- ✅ Sample data import option
- ✅ "Create your first claim" call-to-action
- ✅ Quick-start guide in the empty state

---

## Phase 3 - Not Implementing (DONT)

### Concurrent Edits (Optimistic Locking) - DONT

**Reason:** Not implementing for this assessment scope. Would require:
- Adding RowVersion field to entities
- 409 Conflict handling
- User refresh prompts
- Database transaction management

---

### Authentication & Authorization - DONT

**Reason:** Not implementing for this assessment scope. Would require:
- JWT or OAuth2 authentication
- Role-based access control (RBAC)
- User management system
- Audit logging for all user actions
- Session management

---

### Audit Trail Completeness - DONT

**Reason:** Not implementing full audit trail. Current implementation logs status changes only. Full implementation would require:
- Log all field changes (before/after values)
- Log who made the change (user ID)
- Log when the change was made
- Immutable audit log (cannot be deleted)
- Change history view in UI
- GDPR-compliant data retention policies

---

### Database Migration Strategy - DONT

**Reason:** Not implementing EF migrations. Current implementation uses `EnsureCreated()` which is sufficient for local development. EF migrations would require:
- Version-controlled migration scripts
- CI/CD pipeline integration
- Staging environment testing
- Rollback strategy
- Database backup before migration

---

### Document Upload - DONT

**Reason:** Not implementing for this assessment scope. Would require:
- File upload UI
- File size validation
- File type validation
- Virus scanning integration
- Cloud storage (Azure Blob Storage, S3)
- Document versioning

---

### Pagination - DONT

**Reason:** Not implementing for this assessment scope. Current dataset is small. Pagination would require:
- Server-side pagination logic
- Page size configuration
- Maximum page size limits
- Cursor-based pagination for large datasets
- Caching for frequently accessed data

---

### Search & Advanced Filtering - DONT

**Reason:** Not implementing beyond current basic filtering. Advanced search would require:
- Full-text search with Elasticsearch
- Saved filter presets
- Search history
- Search analytics
- Relevance scoring

---

### Monitoring (Splunk, Dynatrace, Grafana) - DONT

**Reason:** Not implementing for this assessment scope. Would require:
- Splunk integration for log aggregation
- Dynatrace for application performance monitoring
- Grafana for metrics visualization
- Infrastructure setup and configuration
- Ongoing maintenance and monitoring

---

## Phase 3 Implementation Notes (Document Upload, Pagination, Search)

### Document Upload - DO (Implemented)

**Current Implementation:**
- File size limits: 10MB per file, 50MB total per claim
- File type validation (case-insensitive): PDF, JPG, PNG, DOC, DOCX, XLS, XLSX, TXT, ZIP, RAR, TIFF, BMP, GIF
- Local file storage in `uploads/` folder
- Only metadata stored in database (file path, size, type, etc.)
- Upload UI with description and document type selection
- Document list with download button
- Image preview for JPG/PNG files
- Delete functionality

**File Naming Strategy:**

**Current Approach (GUID):**
```
Format: {GUID}{file-extension}
Example: a1b2c3d4-e5f6-7890-abcd-ef1234567890.pdf
```
- **Pros:** Guaranteed uniqueness, no risk of conflicts, simple implementation
- **Cons:** Not human-readable, difficult to identify files by name in the uploads folder
- **Original filename** is preserved in the database for display purposes

**Alternative 1: Claim Number + Timestamp + Filename**
```
Format: {claimnumber}_{timestamp}_{filename}
Example: CLM-1234567890_2024-12-15-14-30-45_invoice.pdf
```
- **Pros:** Organized by claim, human-readable, no risk of overwrites
- **Cons:** Longer filenames, requires timestamp generation
- **Use Case:** Better for file system organization and manual inspection

**Alternative 2: Claim Number + Filename**
```
Format: {claimnumber}_{filename}
Example: CLM-1234567890_invoice.pdf
```
- **Pros:** Organized by claim, human-readable, simple
- **Cons:** **Risk of file overwrites** if same claim has multiple files with same name
- **Mitigation:** Would need duplicate detection or counter suffix (`_1`, `_2`, etc.)
- **Use Case:** Good for simple use cases where duplicate filenames are rare

**Decision for This Project:**
Using **GUID approach** because:
- Guaranteed uniqueness without additional logic
- No risk of file overwrites
- Standard practice for file uploads
- Original filename preserved in database for display
- Files are typically accessed through the UI, not directly from the file system

**Production Considerations:**
In production, consider:
- **Claim Number + Timestamp + Filename** for better organization
- **Cloud Storage** (Azure Blob Storage, S3) which can handle naming collisions automatically
- **File metadata** stored in database for indexing and search
- **File lifecycle management** for cleanup and archiving

**What NOT to Implement:**
- ❌ Malware scanning
- ❌ Cloud storage (Azure Blob Storage, S3)
- ❌ Virus scanning for security

**Production Considerations:**
In production, the following would be needed:
- **Cloud Storage**: Migrate from local file system to Azure Blob Storage or AWS S3 for scalability and redundancy
- **Malware Scanning**: Integrate with virus scanning services (e.g., Microsoft Defender for Cloud, ClamAV) before storing files
- **CDN Integration**: Use CDN for faster file delivery
- **File Encryption**: Encrypt files at rest and in transit
- **Access Control**: Implement proper file access controls based on user roles
- **Backup Strategy**: Implement automated backup and disaster recovery for uploaded files
- **File Lifecycle Management**: Implement automatic cleanup of old/unused files

---

### Pagination - DO (Implemented)

**Current Implementation:**
- Page-based pagination (skip/take)
- Default page size: 25 claims per page
- Page size options: 10, 25, 50, 100
- Server-side filtering to reduce result set
- Traditional pagination with page numbers (1, 2, 3...)
- 100 sample claims added to demonstrate pagination

**What NOT to Implement:**
- ❌ Infinite scroll
- ❌ Caching (as of now)

**Production Considerations:**
In production, the following would be needed:
- **Caching**: Implement Redis caching for frequently accessed data to reduce database load
- **Cursor-based Pagination**: For very large datasets (millions of records), consider cursor-based pagination for better performance
- **Database Indexing**: Ensure proper indexes on frequently queried fields (status, assignedTo, created_at)
- **Query Optimization**: Use database-specific optimizations (e.g., SQL Server's OFFSET FETCH for large offsets)
- **Load Testing**: Perform load testing to determine optimal page size for the workload
- **Analytics**: Track pagination usage patterns to optimize default page size

---

### Search & Advanced Filtering - DO (Implemented)

**Current Implementation:**
- Basic filtering with single-select status dropdown
- Assigned to text input filter
- Filter and Clear buttons

**What NOT to Implement:**
- ❌ Elasticsearch for advanced search capabilities

**Production Considerations:**
In production, the following would be needed:
- **Elasticsearch Integration**: For large datasets, migrate to Elasticsearch for full-text search with better performance
- **Search Analytics**: Track search patterns to improve relevance
- **Saved Filters Persistence**: Allow users to save custom filters and persist them in the database
- **Advanced Search Syntax**: Support operators like AND, OR, NOT, wildcards
- **Search Suggestions**: Implement autocomplete/typeahead for search terms
- **Search Performance**: Implement search result caching with TTL
- **Faceted Search**: Add more facets (e.g., by policy type, market, loss amount ranges)

---

### Column Filtering Approach

**Current Implementation:**
- Hardcoded filters for Status, Assigned To, Policy, and Type
- Fixed set of filter options with type-safe parameters
- Simple LINQ queries with compile-time validation

**Why Hardcoded Filtering is Appropriate for This Project:**

| Aspect | Hardcoded Filtering | Dynamic Column Filtering |
|--------|-------------------|------------------------|
| **Complexity** | Simple, easy to understand | Complex, requires dynamic query building |
| **Type Safety** | Compile-time checking | Runtime errors possible |
| **Performance** | No reflection overhead | Additional overhead for dynamic queries |
| **Maintainability** | Easier to debug and maintain | More code to maintain |
| **Flexibility** | Fixed columns | User-configurable columns |

**When to Use Dynamic Column Filtering:**
- User-configurable table schemas
- Dozens or hundreds of columns
- Runtime column selection
- Admin panels with dynamic views

**For This Assessment:**
Hardcoded filtering is the right choice because:
- Fixed schema with a known set of columns
- Sufficient for the current requirements
- Demonstrates clean, maintainable code
- No unnecessary complexity

---



## Notes for Walkthrough

When discussing edge cases during the walkthrough:

1. **Acknowledge the limitation**: "I didn't implement X because..."
2. **Explain the trade-off**: "Given the 2-3 hour time constraint, I prioritized..."
3. **Show production awareness**: "In production, I would implement..."
4. **Demonstrate good judgment**: "This is a reasonable trade-off because..."
5. **Be prepared for follow-up**: "If the panel asks about Y, I would say..."

**Key phrase:** "This demonstrates that I understand real-world concerns and made intentional trade-offs based on the assessment scope, not oversights."
