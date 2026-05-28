using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SyncStock.Contracts.Reports;
using SyncStock.Services.Reports;

namespace SyncStock.Controllers.Api;

[ApiController]
[Authorize]
[Route("api/reports")]
public sealed class ReportsApiController : ControllerBase
{
    private readonly IReportsService _reportsService;

    public ReportsApiController(IReportsService reportsService)
    {
        _reportsService = reportsService;
    }

    [HttpGet("stock-movements")]
    public async Task<ActionResult<IReadOnlyList<ReportMovementResponse>>> GetMovements(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to,
        [FromQuery] string? type,
        [FromQuery] int? productId,
        CancellationToken cancellationToken)
    {
        var validation = ValidateFilters(from, to, type);
        if (validation is not null)
        {
            return validation;
        }

        return Ok(await _reportsService.GetMovementsAsync(
            from,
            to,
            type,
            productId,
            cancellationToken));
    }

    [HttpGet("stock-summary")]
    public async Task<ActionResult<ReportSummaryResponse>> GetSummary(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to,
        CancellationToken cancellationToken)
    {
        var validation = ValidateFilters(from, to);
        if (validation is not null)
        {
            return validation;
        }

        return Ok(await _reportsService.GetSummaryAsync(from, to, cancellationToken));
    }

    [HttpGet("export.csv")]
    public async Task<IActionResult> ExportCsv(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to,
        [FromQuery] string? type,
        [FromQuery] int? productId,
        CancellationToken cancellationToken)
    {
        var validation = ValidateFilters(from, to, type);
        if (validation is not null)
        {
            return validation;
        }

        var csv = await _reportsService.ExportMovementsCsvAsync(
            from,
            to,
            type,
            productId,
            cancellationToken);

        return File(
            Encoding.UTF8.GetBytes(csv),
            "text/csv; charset=utf-8",
            $"syncstock-relatorio-{DateTime.UtcNow:yyyyMMddHHmmss}.csv");
    }

    private static BadRequestObjectResult? ValidateFilters(
        DateOnly? from,
        DateOnly? to,
        string? type = null)
    {
        if (from.HasValue && to.HasValue && from.Value > to.Value)
        {
            return new BadRequestObjectResult(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Periodo invalido",
                Detail = "Periodo invalido: data inicial maior que data final."
            });
        }

        if (!string.IsNullOrWhiteSpace(type) && ReportsService.NormalizeType(type) == string.Empty)
        {
            return new BadRequestObjectResult(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Tipo de movimentacao invalido",
                Detail = "Tipo deve ser Entrada ou Saida."
            });
        }

        return null;
    }
}
