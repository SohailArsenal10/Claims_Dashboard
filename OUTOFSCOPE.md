# Out of Scope Features

This document lists features that are out of scope for the current assessment but would be needed in a production environment.

## Authentication & Authorization

**Current State:**
- No authentication - anyone can access any endpoint
- No role-based access control

**Production Requirements:**
- **Default RBAC**: Admin role with full access to all features
- **SSO/OAuth Integration**: Single Sign-On via enterprise identity provider
- **Implementation Options:**
  - JWT (JSON Web Tokens) for stateless authentication
  - OAuth2/OpenID Connect for SSO integration
  - Role-Based Access Control (RBAC) with roles:
    - Admin: Full access to all features
    - Manager: View all claims in their team, approve claims
    - Adjuster: View and update claims assigned to them
    - Viewer: Read-only access
  - User management system (create users, assign roles)
  - Audit logging for all user actions (who changed what and when)
  - Session management and token refresh

**Production Code Example:**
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
}
```

**Why Out of Scope:**
- Requires integration with enterprise identity provider
- Complex user management system
- Adds significant infrastructure requirements
- Assessment scope is focused on core CRUD functionality

---

## Policy Management RBAC

**Current State (Demo Only):**
- Full CRUD access to policies for all users
- Claims adjusters can create, edit, and delete policies
- No role-based restrictions on policy operations

**Production Requirements:**
In a production environment, policy management should be restricted based on user roles:

- **Claims Adjusters**: View-only access to policies
  - Can view policy details (coverage limits, terms, status)
  - Cannot create, edit, or delete policies
  - Reference policies when processing claims
  
- **Underwriters**: Full policy management
  - Can create new policies
  - Can edit policy terms and coverage
  - Can deactivate/delete policies
  - Manage policy lifecycle
  
- **Policy Administrators**: Full policy management with audit
  - All underwriter permissions
  - Can approve policy changes
  - Audit trail for all policy modifications
  
- **Compliance Officers**: Read-only audit access
  - View policy change history
  - Cannot modify policies

**Production Code Example:**
```csharp
// Policy creation - Underwriter or Admin only
[HttpPost]
[Authorize(Roles = "Underwriter,Admin")]
public async Task<ActionResult<PolicyDto>> CreatePolicy(CreatePolicyDto createDto)
{
    // Create policy logic
}

// Policy update - Underwriter or Admin only
[HttpPut("{id}")]
[Authorize(Roles = "Underwriter,Admin")]
public async Task<IActionResult> UpdatePolicy(int id, UpdatePolicyDto updateDto)
{
    // Update policy logic
    // Log all changes to audit trail
}

// Policy delete - Admin only
[HttpDelete("{id}")]
[Authorize(Roles = "Admin")]
public async Task<IActionResult> DeletePolicy(int id)
{
    // Delete policy logic
}

// Policy view - All authenticated users
[HttpGet("{id}")]
[Authorize]
public async Task<ActionResult<PolicyDto>> GetPolicy(int id)
{
    // View policy logic
}
```

**Business Justification:**
- Policies are legal contracts between insurer and policyholder
- Unauthorized policy changes could lead to fraud or compliance violations
- Policy modifications require documented business justification
- Regulatory requirements mandate proper approval workflows
- Audit trail is essential for compliance and dispute resolution

**Why Out of Scope:**
- This is a demo/assessment demonstrating full CRUD capabilities
- RBAC implementation would require user management system
- Role-based UI changes add complexity beyond assessment scope
- Current implementation demonstrates all CRUD operations for assessment evaluation

---

## Concurrent Edits (Optimistic Locking)

**Current State:**
- No optimistic locking implementation
- Last write wins on updates

**Production Requirements:**
- Add `RowVersion` (timestamp) field to entities
- On update, check if row version matches what was read
- If not, return 409 Conflict and ask user to refresh
- Alternatively, use pessimistic locking with database transactions for critical operations
- UI should show conflict resolution options (overwrite, refresh, merge)

**Production Code Example:**
```csharp
public class Claim
{
    public int Id { get; set; }
    public string ClaimNumber { get; set; }
    public byte[] RowVersion { get; set; } // Timestamp for optimistic locking
}

// In controller
[HttpPut("{id}")]
public async Task<IActionResult> UpdateClaim(int id, UpdateClaimDto dto)
{
    var claim = await _context.Claims.FindAsync(id);
    
    if (claim == null)
        return NotFound();
    
    // Check RowVersion
    if (!claim.RowVersion.SequenceEqual(dto.RowVersion))
    {
        return Conflict("This record has been modified by another user. Please refresh and try again.");
    }
    
    // Update...
    claim.RowVersion = new byte[8]; // Will be updated by EF
    
    await _context.SaveChangesAsync();
    return NoContent();
}
```

**Why Out of Scope:**
- Adds complexity to data model
- Requires UI changes for conflict resolution
- Assessment scope is focused on basic CRUD

---

## Audit Trail Completeness

**Current State:**
- Partial implementation (status changes only via ClaimEvents)
- No field-level logging (before/after values)

**Production Requirements:**
- Log all field changes (before/after values)
- Log who made the change (user ID)
- Log when the change was made (timestamp)
- Add immutable audit log (cannot be deleted or modified)
- Add change history view in UI
- Implement GDPR-compliant data retention policies
- Log API calls, authentication events, authorization failures

**Production Code Example:**
```csharp
public class AuditLog
{
    public int Id { get; set; }
    public string UserId { get; set; }
    public string EntityType { get; set; }
    public string EntityId { get; set; }
    public string FieldName { get; set; }
    public string OldValue { get; set; }
    public string NewValue { get; set; }
    public string Action { get; set; } // Create, Update, Delete
    public DateTime Timestamp { get; set; }
    public string IpAddress { get; set; }
    public string UserAgent { get; set; }
}

// Middleware to log all changes
public class AuditMiddleware
{
    public async Task InvokeAsync(HttpContext context, RequestDelegate next)
    {
        // Log request
        await next(context);
        
        // Log response
        if (context.Response.StatusCode < 400)
        {
            // Log successful operations to audit trail
        }
    }
}
```

**Why Out of Scope:**
- Requires significant database schema changes
- Adds complexity to all CRUD operations
- Assessment scope has basic audit trail via ClaimEvents

---

## Database Migration Strategy

**Current State:**
- Basic implementation using `EnsureCreated()`
- No version control of schema changes
- No rollback mechanism

**Production Requirements:**
- Use Entity Framework Migrations
- Version-controlled schema changes
- Automatic migration on deployment
- Rollback capability for failed migrations
- Data seeding in migrations
- Environment-specific migration scripts (dev, staging, prod)

**Production Commands:**
```bash
# Create migration
dotnet ef migrations add AddPolicyExpirationDate

# Update database
dotnet ef database update

# Rollback migration
dotnet ef database update PreviousMigrationName
```

**Why Out of Scope:**
- Assessment uses SQLite with EnsureCreated() for simplicity
- Migrations add complexity for local development
- Database schema is stable for assessment scope

---

## Monitoring (Splunk/Dynatrace/Grafana)

**Current State:**
- No monitoring integration
- No application performance tracking
- No error logging to external systems

**Production Requirements:**
- **Application Insights** (Azure Monitor) or **Splunk** for:
  - Application logging
  - Error tracking and alerting
  - Performance monitoring
  - User behavior analytics
- **Grafana** for:
  - Custom dashboards
  - Metrics visualization
  - Real-time monitoring
- **Dynatrace** for:
  - APM (Application Performance Monitoring)
  - Distributed tracing
  - Automatic anomaly detection
- Log correlation across microservices
- Alerting on critical errors
- Performance baselines and SLA monitoring

**Production Code Example:**
```csharp
// Application Insights integration
builder.Services.AddApplicationInsightsTelemetry();
builder.Services.AddApplicationInsightsKubernetesEnricher();

// Structured logging
_logger.LogInformation("Claim {ClaimId} updated by {UserId} from {OldStatus} to {NewStatus}", 
    claimId, userId, oldStatus, newStatus);

// Metrics
_telemetryClient.TrackMetric("ClaimsProcessed", 1);
```

**Why Out of Scope:**
- Requires external infrastructure setup
- Needs enterprise monitoring licenses
- Assessment scope is focused on core functionality

---

## Advanced Search (Elasticsearch)

**Current State:**
- Basic filtering with single-select dropdowns
- Full-text search not implemented
- No saved filter presets

**Production Requirements:**
- **Elasticsearch** or **Azure Cognitive Search** for:
  - Full-text search across all fields
  - Fuzzy matching and typo tolerance
  - Search relevance scoring
  - Faceted search with dynamic filters
  - Search analytics (what users search for)
  - Search suggestions/typeahead
  - Search result caching with TTL
- **Saved Filters Persistence:**
  - Allow users to save custom filters
  - Persist filters in database
  - Share filters between users
- **Advanced Search Syntax:**
  - Support operators: AND, OR, NOT, wildcards (*)
  - Phrase search with quotes
  - Field-specific search (e.g., status:Approved description:collision)
  - Date range queries
  - Numeric range queries

**Production Code Example:**
```csharp
// Elasticsearch integration
var searchResponse = await _elasticClient.SearchAsync<Claim>(s => s
    .Index("claims")
    .Query(q => q
        .MultiMatch(m => m
            .Fields(f => f.Field(p => p.Description, 2)
                        .Field(p => p.ClaimNumber, 3)
                        .Field(p => p.PolicyHolderName, 2))
            .Query(searchTerm, QueryType.BoolPrefix)
        )
    )
);
```

**Why Out of Scope:**
- Requires Elasticsearch cluster setup
- Adds infrastructure complexity
- Basic filtering is sufficient for assessment scope

---

## File Storage (Cloud Storage)

**Current State:**
- Local file storage in `uploads/` folder
- Only file path stored in database
- No cloud storage integration

**Production Requirements:**
- **Azure Blob Storage** or **AWS S3** for:
  - Scalable file storage
  - High availability and durability
  - CDN integration for fast file delivery
  - File encryption at rest and in transit
  - Access control based on user roles
  - Backup strategy and disaster recovery
  - File lifecycle management (automatic deletion after retention period)
- **Malware scanning** integration:
  - Scan uploaded files before storage
  - Quarantine infected files
  - Alert security team on malware detection

**Why Out of Scope:**
- Requires cloud service setup
- Additional infrastructure costs
- Local storage is sufficient for assessment demo

---

## Deployment Automation

**Current State:**
- Manual deployment (clone repo, run locally)
- No CI/CD pipeline
- No containerization

**Production Requirements:**
- **Docker containerization** for:
  - Consistent environments across dev/staging/production
  - Easy scaling with orchestration (Kubernetes, Docker Swarm)
  - Versioned deployments with rollback capability
- **CI/CD Pipeline** (GitLab CI or GitHub Actions) for:
  - Automated testing on every commit
  - Automated builds and deployments
  - Environment-specific configurations
  - Rollback on failed deployments
- **Infrastructure as Code** (Terraform, ARM templates) for:
  - Reproducible infrastructure setup
  - Version-controlled infrastructure changes
  - Multi-environment management

**Why Out of Scope:**
- Assessment is focused on core functionality
- Local execution is sufficient for demonstration
- CI/CD requires pipeline setup and infrastructure

---

## Summary

The following features are out of scope for this assessment but would be required in a production environment:

| Feature | Current State | Production Requirement |
|----------|---------------|----------------------|
| Authentication & Authorization | None | SSO/OAuth + RBAC + Audit Logging |
| Concurrent Edits | None | Optimistic Locking + Conflict Resolution |
| Audit Trail | Partial (status only) | Full field-level logging + Immutable log |
| Database Migrations | EnsureCreated | EF Migrations + Rollback |
| Monitoring | None | Splunk/Dynatrace/Grafana + App Insights |
| Advanced Search | Basic filtering | Elasticsearch + Saved Filters + Analytics |
| File Storage | Local files | Azure Blob Storage/S3 + CDN + Encryption |
| Deployment | Manual | Docker + CI/CD + IaC |

These items are documented here to provide a roadmap for production-ready implementation beyond the assessment scope.
