using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SyncStock.Contracts.Dashboard;
using SyncStock.Services.Dashboard;

namespace SyncStock.Controllers.Api;

[ApiController]
[Authorize]
[Route("api/dashboard")]
public sealed class DashboardApiController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardApiController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummaryResponse>> GetSummary(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to,
        CancellationToken cancellationToken)
    {
        if (from > to)
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid period",
                Detail = "The start date must be less than or equal to the end date."
            });
        }

        return Ok(await _dashboardService.GetSummaryAsync(from, to, cancellationToken));
    }
}
