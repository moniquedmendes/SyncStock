using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SyncStock.Contracts.Settings;
using SyncStock.Services.Settings;

namespace SyncStock.Controllers.Api;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/settings")]
public sealed class SettingsApiController : ControllerBase
{
    private readonly ISettingsService _settingsService;

    public SettingsApiController(ISettingsService settingsService)
    {
        _settingsService = settingsService;
    }

    [HttpGet]
    public async Task<ActionResult<SettingsResponse>> GetSettings(CancellationToken cancellationToken)
    {
        return Ok(await _settingsService.GetSettingsAsync(cancellationToken));
    }

    [HttpPut]
    public async Task<ActionResult<SettingsResponse>> UpdateSettings(
        [FromBody] UpdateSettingsRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _settingsService.UpdateSettingsAsync(request, cancellationToken));
    }
}
