using SyncStock.Contracts.Reports;

namespace SyncStock.Services.Reports;

public interface IReportsService
{
    Task<IReadOnlyList<ReportMovementResponse>> GetMovementsAsync(
        DateOnly? from = null,
        DateOnly? to = null,
        string? type = null,
        int? productId = null,
        CancellationToken cancellationToken = default);

    Task<ReportSummaryResponse> GetSummaryAsync(
        DateOnly? from = null,
        DateOnly? to = null,
        CancellationToken cancellationToken = default);

    Task<string> ExportMovementsCsvAsync(
        DateOnly? from = null,
        DateOnly? to = null,
        string? type = null,
        int? productId = null,
        CancellationToken cancellationToken = default);
}
