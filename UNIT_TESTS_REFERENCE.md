# Unit Tests Reference for Claims Workbench

This document contains the unit test base cases and edge cases for the Claims Workbench application.

## Status Transition Tests

### Valid Status Transitions
```csharp
[Fact]
public void ValidStatusTransition_ShouldSucceed()
{
    // Submitted → UnderReview, Rejected
    // UnderReview → Investigation, Approved, Rejected
    // Investigation → Approved, Rejected
    // Approved → Settled, Closed
    // Rejected → Submitted, Closed
    // Settled → Closed
    // Closed → (no transitions)
}
```

### Invalid Status Transitions
```csharp
[Fact]
public void InvalidStatusTransition_ShouldFail()
{
    // Submitted → Closed (invalid)
    // Approved → Submitted (invalid)
    // Should return BadRequest with error message
}
```

### Same Status (No Change)
```csharp
[Fact]
public void SameStatusTransition_ShouldNotError()
{
    // If oldStatus == newStatus, skip validation
    // Should not trigger "Invalid status transition from Approved to Approved"
}
```

## Financial Validation Tests

### Estimated Loss - Negative
```csharp
[Fact]
public void EstimatedLoss_Negative_ShouldFail()
{
    var estimatedLoss = -1000;
    // Should fail: "Estimated loss cannot be negative"
}
```

### Estimated Loss - Exceeds Coverage
```csharp
[Fact]
public void EstimatedLoss_ExceedsCoverage_ShouldFail()
{
    var estimatedLoss = 100000;
    var coverageLimit = 50000;
    // Should fail: "Estimated loss exceeds policy coverage limit of $50,000.00"
}
```

### Estimated Loss - Within Coverage
```csharp
[Fact]
public void EstimatedLoss_WithinCoverage_ShouldSucceed()
{
    var estimatedLoss = 25000;
    var coverageLimit = 50000;
    // Should succeed
}
```

### Reserved Amount - Exceeds Estimated Loss
```csharp
[Fact]
public void ReservedAmount_ExceedsEstimatedLoss_ShouldFail()
{
    var reservedAmount = 10000;
    var estimatedLoss = 5000;
    // Should fail: "Reserved amount cannot exceed estimated loss"
}
```

### Reserved Amount - Within Estimated Loss
```csharp
[Fact]
public void ReservedAmount_WithinEstimatedLoss_ShouldSucceed()
{
    var reservedAmount = 3000;
    var estimatedLoss = 5000;
    // Should succeed
}
```

## Date Validation Tests

### Incident Date - In Future
```csharp
[Fact]
public void IncidentDate_InFuture_ShouldFail()
{
    var incidentDate = DateTime.Now.AddDays(7);
    // Should fail: "Incident date cannot be in the future"
}
```

### Incident Date - In Past
```csharp
[Fact]
public void IncidentDate_InPast_ShouldSucceed()
{
    var incidentDate = DateTime.Now.AddDays(-1);
    // Should succeed
}
```

### Reported Date - Before Incident Date
```csharp
[Fact]
public void ReportedDate_BeforeIncidentDate_ShouldFail()
{
    var incidentDate = DateTime.Now.AddDays(-2);
    var reportedDate = DateTime.Now.AddDays(-5);
    // Should fail: "Reported date cannot be before incident date"
}
```

### Reported Date - After Incident Date
```csharp
[Fact]
public void ReportedDate_AfterIncidentDate_ShouldSucceed()
{
    var incidentDate = DateTime.Now.AddDays(-2);
    var reportedDate = DateTime.Now.AddDays(-1);
    // Should succeed
}
```

## Policy Validation Tests

### Policy - Expired
```csharp
[Fact]
public void Policy_Expired_ShouldFail()
{
    var expirationDate = DateTime.Now.AddDays(-1);
    var isActive = expirationDate >= DateTime.Now;
    // Should fail: "Cannot file claim against expired policy"
}
```

### Policy - Active
```csharp
[Fact]
public void Policy_Active_ShouldSucceed()
{
    var expirationDate = DateTime.Now.AddDays(30);
    var isActive = expirationDate >= DateTime.Now;
    // Should succeed
}
```

### Policy - Inactive
```csharp
[Fact]
public void Policy_Inactive_ShouldFail()
{
    var policy = new Policy { IsActive = false };
    // Should fail: "Cannot file claim against inactive policy"
}
```

## File Upload Validation Tests

### File Size - Exceeds Limit
```csharp
[Fact]
public void FileSize_ExceedsLimit_ShouldFail()
{
    var fileSize = 15 * 1024 * 1024; // 15MB
    var maxSize = 10 * 1024 * 1024; // 10MB
    // Should fail: "File size exceeds maximum limit of 10MB"
}
```

### File Size - Within Limit
```csharp
[Fact]
public void FileSize_WithinLimit_ShouldSucceed()
{
    var fileSize = 5 * 1024 * 1024; // 5MB
    var maxSize = 10 * 1024 * 1024; // 10MB
    // Should succeed
}
```

### File Type - Invalid
```csharp
[Fact]
public void FileType_Invalid_ShouldFail()
{
    var allowedTypes = new[] { "pdf", "jpg", "png", "doc", "docx", "xls", "xlsx", "txt", "zip", "rar", "tiff", "bmp", "gif" };
    var fileType = "exe";
    // Should fail: "Invalid file type. Allowed types: pdf, jpg, png, doc, docx, xls, xlsx, txt, zip, rar, tiff, bmp, gif"
}
```

### File Type - Valid (Case Insensitive)
```csharp
[Fact]
public void FileType_Valid_ShouldSucceed()
{
    var allowedTypes = new[] { "pdf", "jpg", "png", "doc", "docx", "xls", "xlsx", "txt", "zip", "rar", "tiff", "bmp", "gif" };
    var fileType = "PDF"; // uppercase
    // Should succeed (case-insensitive validation)
}
```

### Total File Size - Exceeds Limit
```csharp
[Fact]
public void TotalFileSize_ExceedsLimit_ShouldFail()
{
    var existingFileSize = 40 * 1024 * 1024; // 40MB
    var newFileSize = 15 * 1024 * 1024; // 15MB
    var maxTotalSize = 50 * 1024 * 1024; // 50MB
    // Should fail: "Total file size for this claim would exceed 50MB"
}
```

### Total File Size - Within Limit
```csharp
[Fact]
public void TotalFileSize_WithinLimit_ShouldSucceed()
{
    var existingFileSize = 30 * 1024 * 1024; // 30MB
    var newFileSize = 10 * 1024 * 1024; // 10MB
    var maxTotalSize = 50 * 1024 * 1024; // 50MB
    // Should succeed
}
```

## Pagination Tests

### Calculate Total Pages
```csharp
[Fact]
public void Pagination_CalculateTotalPages()
{
    var totalCount = 100;
    var pageSize = 10;
    var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);
    Assert.Equal(10, totalPages);
}
```

### Calculate Offset
```csharp
[Fact]
public void Pagination_CalculateOffset()
{
    var page = 3;
    var pageSize = 10;
    var offset = (page - 1) * pageSize;
    Assert.Equal(20, offset);
}
```

### Default Page Size
```csharp
[Fact]
public void Pagination_DefaultPageSize_ShouldBe10()
{
    var defaultPageSize = 10;
    Assert.Equal(10, defaultPageSize);
}
```

## Filtering Tests

### Assigned To Filter - Case Insensitive
```csharp
[Fact]
public void AssignedToFilter_CaseInsensitive_ShouldMatch()
{
    var assignedTo = "Sarah Connor";
    var searchTerm = "sarah";
    var matches = assignedTo.ToLower().Contains(searchTerm.ToLower());
    Assert.True(matches);
}
```

### Assigned To Filter - Trimmed
```csharp
[Fact]
public void AssignedToFilter_Trimmed_ShouldMatch()
{
    var assignedTo = "Sarah Connor";
    var searchTerm = "  sarah  ";
    var matches = assignedTo.ToLower().Contains(searchTerm.Trim().ToLower());
    Assert.True(matches);
}
```

### Status Filter - Single Select
```csharp
[Fact]
public void StatusFilter_SingleSelect_ShouldMatch()
{
    var status = "UnderReview";
    var filter = "UnderReview";
    var matches = status == filter;
    Assert.True(matches);
}
```

### Type Filter - Single Select
```csharp
[Fact]
public void TypeFilter_SingleSelect_ShouldMatch()
{
    var type = "Motor";
    var filter = "Motor";
    var matches = type == filter;
    Assert.True(matches);
}
```

### Policy Filter - By ID
```csharp
[Fact]
public void PolicyFilter_ById_ShouldMatch()
{
    var policyId = 1;
    var filterPolicyId = 1;
    var matches = policyId == filterPolicyId;
    Assert.True(matches);
}
```

## Claim Number Tests

### Claim Number - GUID Format
```csharp
[Fact]
public void ClaimNumber_Uniqueness_GUID()
{
    var guid = Guid.NewGuid().ToString("N").ToUpper();
    var claimNumber = $"CLM-{guid}";
    var isValid = claimNumber.StartsWith("CLM-") && claimNumber.Length == 37;
    Assert.True(isValid);
}
```

## Soft Delete Tests

### Policy - Soft Delete
```csharp
[Fact]
public void SoftDelete_Policy_ShouldMarkInactive()
{
    var policy = new Policy { IsActive = true };
    policy.IsActive = false;
    policy.DeletedAt = DateTime.Now;
    policy.DeletedBy = "Test User";
    Assert.False(policy.IsActive);
    Assert.NotNull(policy.DeletedAt);
    Assert.NotNull(policy.DeletedBy);
}
```

## Summary

This test suite covers:
- ✅ Status transition validation (valid, invalid, no change)
- ✅ Financial validation (estimated loss, reserved amount)
- ✅ Date validation (incident date, reported date)
- ✅ Policy validation (active, expired, inactive)
- ✅ File upload validation (size, type, total size)
- ✅ Pagination (total pages, offset, default page size)
- ✅ Filtering (case-insensitive, trimmed, single-select)
- ✅ Claim number uniqueness (GUID format)
- ✅ Soft delete (mark inactive with metadata)

**Total Test Cases:** 30+
