var builder = WebApplication.CreateBuilder(args);

// Allow local frontend to call the API
builder.Services.AddCors();

var app = builder.Build();
app.UseCors(policy => policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
app.MapGet("/api/companies/search", (string q) =>
{
    // Mock database of corporate accounts
    var allCompanies = new[] {
        new { id = 101, name = "Acme Corp" },
        new { id = 102, name = "Global Tech" },
        new { id = 103, name = "Stark Industries" },
        new { id = 104, name = "Wayne Enterprises" },
        new { id = 105, name = "Eclatos" }
    };

    if (string.IsNullOrWhiteSpace(q)) return Results.Ok(allCompanies);

    var filtered = allCompanies
        .Where(c => c.name.Contains(q, StringComparison.OrdinalIgnoreCase))
        .ToList();

    return Results.Ok(filtered);
});

app.MapGet("/api/hotel/rooms/101", () =>
{
    return Results.Ok(new
    {
        metadata = new
        {
            responseTypeName = "RoomDetail",
            version = "1.0.0"
        },
        data = new
        {
            roomNumber = "101",
            status = "Dirty",
            isClean = false, // Testing boolean formatting
            roomFeatures = new[] { "Ocean View", "Mini Bar", "Balcony" }, // Testing standard Array dump
            uiActions = new
            {
                markClean = new { label = "Mark as Clean", method = "PATCH", href = "/api/hotel/rooms/101/status" }
            },

            guestDetails = new
            {
                guestName = "Jane Doe",
                loyaltyTier = "Platinum",
                corporateAccountId = (int?)null, // Currently no corporate account
                uiActions = new
                {
                    edit = new
                    {
                        label = "Edit Guest",
                        method = "PATCH",
                        href = "/api/guests/998/edit",
                        payloadSchema = new
                        {
                            guestName = "string",
                            loyaltyTier = new { type = "string", @enum = new[] { "Standard", "Gold", "Platinum", "Diamond" } },
                            corporateAccountId = "number" // The API just asks for a number. The View Schema will turn it into an LOV.
                        }
                    }
                }
            },

            billingInfo = new
            {
                currentBalance = 450.00,
                currency = "USD",
                uiActions = new { pay = new { label = "Process Payment", method = "POST", href = "/api/billing/pay" } }
            },

            // Testing Level-3 Deep Nesting
            maintenanceLog = new
            {
                lastInspected = "2026-04-28",
                passedInspection = true,
                inspectorDetails = new
                {
                    inspectorName = "Bob Builder",
                    inspectorId = "EMP-98234" // Will be hidden by Tier 1 override
                }
            }
        }
    });
});



app.Run();