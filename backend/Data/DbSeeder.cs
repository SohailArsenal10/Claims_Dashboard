using ClaimsWorkbench.Api.Models;

namespace ClaimsWorkbench.Api.Data;

public static class DbSeeder
{
    public static void Seed(ClaimsDbContext context)
    {
        // Check if data already exists
        if (context.Policies.Any())
        {
            return; // Database already seeded
        }

        // Seed Policies
        var policies = new List<Policy>
        {
            new Policy
            {
                PolicyNumber = "POL-2024-001",
                PolicyHolderName = "Motor Policy - US",
                Type = PolicyType.Motor,
                EffectiveDate = new DateTime(2024, 1, 1),
                ExpirationDate = new DateTime(2030, 12, 31),
                CoverageLimit = 50000,
                Market = "US",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            },
            new Policy
            {
                PolicyNumber = "POL-2024-002",
                PolicyHolderName = "Property Policy - UK",
                Type = PolicyType.Property,
                EffectiveDate = new DateTime(2024, 1, 1),
                ExpirationDate = new DateTime(2030, 12, 31),
                CoverageLimit = 100000,
                Market = "UK",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            },
            new Policy
            {
                PolicyNumber = "POL-2024-003",
                PolicyHolderName = "Motor Policy - CA",
                Type = PolicyType.Motor,
                EffectiveDate = new DateTime(2024, 3, 1),
                ExpirationDate = new DateTime(2030, 12, 31),
                CoverageLimit = 75000,
                Market = "CA",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            }
        };

        context.Policies.AddRange(policies);
        context.SaveChanges();

        // Seed Claims
        var claims = new List<Claim>
        {
            new Claim
            {
                ClaimNumber = "CLM-A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6",
                PolicyId = 1,
                Status = ClaimStatus.UnderReview,
                Type = ClaimType.Motor,
                IncidentDate = new DateTime(2024, 12, 10),
                ReportedDate = new DateTime(2024, 12, 11),
                Description = "Rear-end collision at intersection. Vehicle damage to front bumper and hood.",
                EstimatedLoss = 3500,
                ReservedAmount = 3500,
                AssignedTo = "Sarah Connor",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
                Claimants = new List<Claimant>
                {
                    new Claimant
                    {
                        FirstName = "Policy",
                        LastName = "Holder",
                        Email = "policy.holder@email.com",
                        Phone = "555-0101",
                        Role = ClaimantRole.PolicyHolder,
                        Address = "123 Main St, City, State 12345",
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    }
                },
                Events = new List<ClaimEvent>
                {
                    new ClaimEvent
                    {
                        Type = EventType.ClaimSubmitted,
                        Description = "Claim submitted",
                        CreatedBy = "Sarah Connor",
                        CreatedAt = DateTime.UtcNow
                    },
                    new ClaimEvent
                    {
                        Type = EventType.StatusChanged,
                        Description = "Status changed from Submitted to UnderReview",
                        CreatedBy = "Sarah Connor",
                        CreatedAt = DateTime.UtcNow
                    }
                }
            },
            new Claim
            {
                ClaimNumber = "CLM-B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7",
                PolicyId = 2,
                Status = ClaimStatus.Investigation,
                Type = ClaimType.Property,
                IncidentDate = new DateTime(2024, 12, 8),
                ReportedDate = new DateTime(2024, 12, 9),
                Description = "Water damage from burst pipe in kitchen. Flooring and cabinets affected.",
                EstimatedLoss = 12000,
                ReservedAmount = 10000,
                AssignedTo = "Mike Ross",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
                Claimants = new List<Claimant>
                {
                    new Claimant
                    {
                        FirstName = "Policy",
                        LastName = "Holder",
                        Email = "policy.holder@email.com",
                        Phone = "555-0102",
                        Role = ClaimantRole.PolicyHolder,
                        Address = "456 Oak Ave, Town, State 67890",
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    }
                },
                Events = new List<ClaimEvent>
                {
                    new ClaimEvent
                    {
                        Type = EventType.ClaimSubmitted,
                        Description = "Claim submitted",
                        CreatedBy = "Mike Ross",
                        CreatedAt = DateTime.UtcNow
                    },
                    new ClaimEvent
                    {
                        Type = EventType.InvestigationStarted,
                        Description = "Investigation started",
                        CreatedBy = "Mike Ross",
                        CreatedAt = DateTime.UtcNow
                    }
                }
            },
            new Claim
            {
                ClaimNumber = "CLM-C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7R8",
                PolicyId = 3,
                Status = ClaimStatus.Approved,
                Type = ClaimType.Motor,
                IncidentDate = new DateTime(2024, 12, 5),
                ReportedDate = new DateTime(2024, 12, 6),
                Description = "Side-swipe collision in parking lot. Driver side door and mirror damaged.",
                EstimatedLoss = 2500,
                ReservedAmount = 2500,
                AssignedTo = "Sarah Connor",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
                Claimants = new List<Claimant>
                {
                    new Claimant
                    {
                        FirstName = "Policy",
                        LastName = "Holder",
                        Email = "policy.holder@email.com",
                        Phone = "555-0103",
                        Role = ClaimantRole.PolicyHolder,
                        Address = "789 Pine Rd, Village, State 13579",
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    },
                    new Claimant
                    {
                        FirstName = "Witness",
                        LastName = "One",
                        Email = "witness@email.com",
                        Phone = "555-0104",
                        Role = ClaimantRole.Witness,
                        Address = "321 Elm St, Hamlet, State 24680",
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    }
                },
                Events = new List<ClaimEvent>
                {
                    new ClaimEvent
                    {
                        Type = EventType.ClaimSubmitted,
                        Description = "Claim submitted",
                        CreatedBy = "Sarah Connor",
                        CreatedAt = DateTime.UtcNow
                    },
                    new ClaimEvent
                    {
                        Type = EventType.Approved,
                        Description = "Claim approved",
                        CreatedBy = "Sarah Connor",
                        CreatedAt = DateTime.UtcNow
                    }
                }
            }
        };

        // Add more claims to demonstrate pagination (total 100 claims)
        var statuses = new[] { ClaimStatus.Submitted, ClaimStatus.UnderReview, ClaimStatus.Investigation, ClaimStatus.Approved, ClaimStatus.Settled, ClaimStatus.Rejected };
        var types = new[] { ClaimType.Motor, ClaimType.Property, ClaimType.Liability };
        var assignees = new[] { "Sarah Connor", "Mike Ross", "John Doe", "Jane Smith", "Alex Johnson" };
        var descriptions = new[]
        {
            "Vehicle damage from collision",
            "Property damage from water leak",
            "Liability claim for third party damage",
            "Theft of personal property",
            "Fire damage to building",
            "Wind damage to roof",
            "Vandalism to vehicle",
            "Slip and fall injury",
            "Medical malpractice claim",
            "Product liability claim"
        };

        for (int i = 4; i <= 100; i++)
        {
            var random = new Random(i);
            var policy = policies[random.Next(policies.Count)];
            claims.Add(new Claim
            {
                ClaimNumber = $"CLM-{Guid.NewGuid().ToString("N").ToUpper()}",
                PolicyId = policy.Id,
                Status = statuses[random.Next(statuses.Length)],
                Type = types[random.Next(types.Length)],
                IncidentDate = DateTime.UtcNow.AddDays(-random.Next(1, 365)),
                ReportedDate = DateTime.UtcNow.AddDays(-random.Next(1, 365)).AddDays(random.Next(1, 10)),
                Description = descriptions[random.Next(descriptions.Length)],
                EstimatedLoss = random.Next(1000, 50000),
                ReservedAmount = null,
                AssignedTo = assignees[random.Next(assignees.Length)],
                CreatedAt = DateTime.UtcNow.AddDays(-random.Next(1, 365)),
                UpdatedAt = DateTime.UtcNow
            });
        }

        context.Claims.AddRange(claims);
        context.SaveChanges();
    }
}
