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
            roomType = "Deluxe Suite",
            status = "Dirty",
            isOccupied = false,
            lastCleaned = "2026-04-28T09:30:00Z",
            guestDetails = (object?)null,
            
            // The HATEOAS Engine
            uiActions = new
            {
                markClean = new
                {
                    label = "Mark as Clean",
                    method = "PATCH",
                    href = "/api/hotel/rooms/101/status",
                    payloadSchema = new { status = "string" } 
                },
                blockRoom = new
                {
                    label = "Block for Maintenance",
                    method = "POST",
                    href = "/api/hotel/rooms/101/block"
                }
            }
        }
    });
});

app.Run();