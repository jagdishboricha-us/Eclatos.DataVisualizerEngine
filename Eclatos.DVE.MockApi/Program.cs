var builder = WebApplication.CreateBuilder(args);

// Allow local frontend to call the API
builder.Services.AddCors();

var app = builder.Build();
app.UseCors(policy => policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());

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

            // Root level actions
            uiActions = new
            {
                markClean = new { label = "Mark as Clean", method = "PATCH", href = "/api/hotel/rooms/101/status" }
            },

            // Nested Section 1 (Guest Microservice)
            guestDetails = new
            {
                guestName = "Jane Doe",
                loyaltyTier = "Platinum",
                checkInDate = "2026-04-29T14:00:00Z",
                uiActions = new
                {

                    notify = new { label = "Send Notification", method = "POST", href = "/api/guests/998/notify" },
                    edit = new { label = "Edit Guest", method = "PATCH", href = "/api/guests/998/edit" },
                }
            },

            // Nested Section 2 (Billing Microservice)
            billingInfo = new
            {
                currentBalance = 450.00,
                currency = "USD",
                uiActions = new
                {
                    copy = new { label = "Copy Invoice Link", method = "GET", href = "/api/billing/invoice/copy" },
                    pay = new { label = "Process Payment", method = "POST", href = "/api/billing/pay" },
                    edit = new { label = "Edit Guest", method = "PATCH", href = "/api/guests/998/edit" }
                }
            }
        }
    });
});

app.Run();