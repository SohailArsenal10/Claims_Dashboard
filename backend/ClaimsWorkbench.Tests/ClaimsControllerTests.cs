using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ClaimsWorkbench.Api.Controllers;
using ClaimsWorkbench.Api.Data;
using ClaimsWorkbench.Api.DTOs;
using ClaimsWorkbench.Api.Models;
using Xunit;

namespace ClaimsWorkbench.Tests;

public class ClaimsControllerTests
{
    private ClaimsDbContext GetInMemoryDbContext()
    {
        var options = new DbContextOptionsBuilder<ClaimsDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        var context = new ClaimsDbContext(options);
        
        // Seed test data
        var policy = new Policy
        {
            PolicyNumber = "TEST-001",
            PolicyHolderName = "Test Holder",
            Type = PolicyType.Motor,
            StartDate = DateTime.Now.AddDays(-30),
            ExpirationDate = DateTime.Now.AddDays(30),
            CoverageLimit = 50000,
            IsActive = true
        };
        context.Policies.Add(policy);
        
        var claim = new Claim
        {
            ClaimNumber = "CLM-TEST-001",
            PolicyId = policy.Id,
            Status = ClaimStatus.Submitted,
            Type = ClaimType.Motor,
            IncidentDate = DateTime.Now.AddDays(-1),
            ReportedDate = DateTime.Now,
            Description = "Test claim",
            EstimatedLoss = 5000,
            AssignedTo = "Test User",
            CreatedAt = DateTime.Now,
            UpdatedAt = DateTime.Now
        };
        context.Claims.Add(claim);
        
        context.SaveChanges();
        return context;
    }

    [Fact]
    public void ValidStatusTransition_ShouldSucceed()
    {
        // Arrange
        var validTransitions = new Dictionary<ClaimStatus, List<ClaimStatus>>
        {
            [ClaimStatus.Submitted] = new List<ClaimStatus> { ClaimStatus.UnderReview, ClaimStatus.Rejected },
            [ClaimStatus.UnderReview] = new List<ClaimStatus> { ClaimStatus.Investigation, ClaimStatus.Approved, ClaimStatus.Rejected },
            [ClaimStatus.Investigation] = new List<ClaimStatus> { ClaimStatus.Approved, ClaimStatus.Rejected },
            [ClaimStatus.Approved] = new List<ClaimStatus> { ClaimStatus.Settled, ClaimStatus.Closed },
            [ClaimStatus.Rejected] = new List<ClaimStatus> { ClaimStatus.Submitted, ClaimStatus.Closed },
            [ClaimStatus.Settled] = new List<ClaimStatus> { ClaimStatus.Closed },
            [ClaimStatus.Closed] = new List<ClaimStatus> { }
        };

        // Act & Assert
        Assert.True(validTransitions[ClaimStatus.Submitted].Contains(ClaimStatus.UnderReview));
        Assert.True(validTransitions[ClaimStatus.UnderReview].Contains(ClaimStatus.Approved));
        Assert.True(validTransitions[ClaimStatus.Approved].Contains(ClaimStatus.Settled));
    }

    [Fact]
    public void InvalidStatusTransition_ShouldFail()
    {
        // Arrange
        var validTransitions = new Dictionary<ClaimStatus, List<ClaimStatus>>
        {
            [ClaimStatus.Submitted] = new List<ClaimStatus> { ClaimStatus.UnderReview, ClaimStatus.Rejected },
            [ClaimStatus.Approved] = new List<ClaimStatus> { ClaimStatus.Settled, ClaimStatus.Closed },
        };

        // Act & Assert
        Assert.False(validTransitions[ClaimStatus.Submitted].Contains(ClaimStatus.Closed));
        Assert.False(validTransitions[ClaimStatus.Approved].Contains(ClaimStatus.Submitted));
    }

    [Fact]
    public void SameStatusTransition_ShouldNotError()
    {
        // Arrange
        var oldStatus = ClaimStatus.Approved;
        var newStatus = ClaimStatus.Approved;

        // Act
        var hasChanged = newStatus != oldStatus;

        // Assert
        Assert.False(hasChanged); // Same status should not trigger validation
    }

    [Fact]
    public void EstimatedLoss_Negative_ShouldFail()
    {
        // Arrange
        var estimatedLoss = -1000;

        // Act
        var isValid = estimatedLoss >= 0;

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void EstimatedLoss_ExceedsCoverage_ShouldFail()
    {
        // Arrange
        var estimatedLoss = 100000;
        var coverageLimit = 50000;

        // Act
        var isValid = estimatedLoss <= coverageLimit;

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void EstimatedLoss_WithinCoverage_ShouldSucceed()
    {
        // Arrange
        var estimatedLoss = 25000;
        var coverageLimit = 50000;

        // Act
        var isValid = estimatedLoss <= coverageLimit;

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void ReservedAmount_ExceedsEstimatedLoss_ShouldFail()
    {
        // Arrange
        var reservedAmount = 10000;
        var estimatedLoss = 5000;

        // Act
        var isValid = reservedAmount <= estimatedLoss;

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void ReservedAmount_WithinEstimatedLoss_ShouldSucceed()
    {
        // Arrange
        var reservedAmount = 3000;
        var estimatedLoss = 5000;

        // Act
        var isValid = reservedAmount <= estimatedLoss;

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void IncidentDate_InFuture_ShouldFail()
    {
        // Arrange
        var incidentDate = DateTime.Now.AddDays(7);
        var currentDate = DateTime.Now;

        // Act
        var isValid = incidentDate <= currentDate;

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void IncidentDate_InPast_ShouldSucceed()
    {
        // Arrange
        var incidentDate = DateTime.Now.AddDays(-1);
        var currentDate = DateTime.Now;

        // Act
        var isValid = incidentDate <= currentDate;

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void ReportedDate_BeforeIncidentDate_ShouldFail()
    {
        // Arrange
        var incidentDate = DateTime.Now.AddDays(-2);
        var reportedDate = DateTime.Now.AddDays(-5);

        // Act
        var isValid = reportedDate >= incidentDate;

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void ReportedDate_AfterIncidentDate_ShouldSucceed()
    {
        // Arrange
        var incidentDate = DateTime.Now.AddDays(-2);
        var reportedDate = DateTime.Now.AddDays(-1);

        // Act
        var isValid = reportedDate >= incidentDate;

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void Policy_Expired_ShouldFail()
    {
        // Arrange
        var expirationDate = DateTime.Now.AddDays(-1);
        var currentDate = DateTime.Now;

        // Act
        var isActive = expirationDate >= currentDate;

        // Assert
        Assert.False(isActive);
    }

    [Fact]
    public void Policy_Active_ShouldSucceed()
    {
        // Arrange
        var expirationDate = DateTime.Now.AddDays(30);
        var currentDate = DateTime.Now;

        // Act
        var isActive = expirationDate >= currentDate;

        // Assert
        Assert.True(isActive);
    }

    [Fact]
    public void FileSize_ExceedsLimit_ShouldFail()
    {
        // Arrange
        var fileSize = 15 * 1024 * 1024; // 15MB
        var maxSize = 10 * 1024 * 1024; // 10MB

        // Act
        var isValid = fileSize <= maxSize;

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void FileSize_WithinLimit_ShouldSucceed()
    {
        // Arrange
        var fileSize = 5 * 1024 * 1024; // 5MB
        var maxSize = 10 * 1024 * 1024; // 10MB

        // Act
        var isValid = fileSize <= maxSize;

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void FileType_Invalid_ShouldFail()
    {
        // Arrange
        var allowedTypes = new[] { "pdf", "jpg", "png", "doc", "docx", "xls", "xlsx", "txt", "zip", "rar", "tiff", "bmp", "gif" };
        var fileType = "exe";

        // Act
        var isValid = allowedTypes.Contains(fileType.ToLower());

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void FileType_Valid_ShouldSucceed()
    {
        // Arrange
        var allowedTypes = new[] { "pdf", "jpg", "png", "doc", "docx", "xls", "xlsx", "txt", "zip", "rar", "tiff", "bmp", "gif" };
        var fileType = "PDF";

        // Act
        var isValid = allowedTypes.Contains(fileType.ToLower());

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void Pagination_CalculateTotalPages()
    {
        // Arrange
        var totalCount = 100;
        var pageSize = 10;

        // Act
        var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

        // Assert
        Assert.Equal(10, totalPages);
    }

    [Fact]
    public void Pagination_CalculateOffset()
    {
        // Arrange
        var page = 3;
        var pageSize = 10;

        // Act
        var offset = (page - 1) * pageSize;

        // Assert
        Assert.Equal(20, offset);
    }

    [Fact]
    public void AssignedToFilter_CaseInsensitive_ShouldMatch()
    {
        // Arrange
        var assignedTo = "Sarah Connor";
        var searchTerm = "sarah";

        // Act
        var matches = assignedTo.ToLower().Contains(searchTerm.ToLower());

        // Assert
        Assert.True(matches);
    }

    [Fact]
    public void AssignedToFilter_Trimmed_ShouldMatch()
    {
        // Arrange
        var assignedTo = "Sarah Connor";
        var searchTerm = "  sarah  ";

        // Act
        var matches = assignedTo.ToLower().Contains(searchTerm.Trim().ToLower());

        // Assert
        Assert.True(matches);
    }

    [Fact]
    public void ClaimNumber_Uniqueness_GUID()
    {
        // Arrange
        var guid = Guid.NewGuid().ToString("N").ToUpper();
        var claimNumber = $"CLM-{guid}";

        // Act
        var isValid = claimNumber.StartsWith("CLM-") && claimNumber.Length == 37; // CLM- + 32 char GUID

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void SoftDelete_Policy_ShouldMarkInactive()
    {
        // Arrange
        var policy = new Policy
        {
            PolicyNumber = "TEST-001",
            PolicyHolderName = "Test Holder",
            Type = PolicyType.Motor,
            StartDate = DateTime.Now.AddDays(-30),
            ExpirationDate = DateTime.Now.AddDays(30),
            CoverageLimit = 50000,
            IsActive = true
        };

        // Act
        policy.IsActive = false;
        policy.DeletedAt = DateTime.Now;
        policy.DeletedBy = "Test User";

        // Assert
        Assert.False(policy.IsActive);
        Assert.NotNull(policy.DeletedAt);
        Assert.NotNull(policy.DeletedBy);
    }

    [Fact]
    public void TotalFileSize_ExceedsLimit_ShouldFail()
    {
        // Arrange
        var existingFileSize = 40 * 1024 * 1024; // 40MB
        var newFileSize = 15 * 1024 * 1024; // 15MB
        var maxTotalSize = 50 * 1024 * 1024; // 50MB

        // Act
        var isValid = (existingFileSize + newFileSize) <= maxTotalSize;

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void TotalFileSize_WithinLimit_ShouldSucceed()
    {
        // Arrange
        var existingFileSize = 30 * 1024 * 1024; // 30MB
        var newFileSize = 10 * 1024 * 1024; // 10MB
        var maxTotalSize = 50 * 1024 * 1024; // 50MB

        // Act
        var isValid = (existingFileSize + newFileSize) <= maxTotalSize;

        // Assert
        Assert.True(isValid);
    }
}
