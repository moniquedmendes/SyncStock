using SyncStock.Contracts.StockMovements;

namespace SyncStock.Services.StockMovements;

public interface IStockMovementService
{
    Task<StockMovementQueryResult> GetMovementsAsync(
        StockMovementQuery query,
        CancellationToken cancellationToken = default);

    Task<StockMovementResult> CreateMovementAsync(
        CreateStockMovementRequest request,
        CancellationToken cancellationToken = default);
}

public sealed record StockMovementQuery(
    DateTime? From,
    DateTime? To,
    string? Type,
    int? ProductId);

public sealed record StockMovementQueryResult(
    StockMovementQueryError Error,
    IReadOnlyList<StockMovementListItemResponse> Movements)
{
    public bool Succeeded => Error == StockMovementQueryError.None;
}

public sealed record StockMovementResult(
    StockMovementError Error,
    StockMovementResponse? Movement = null)
{
    public bool Succeeded => Error == StockMovementError.None;
}

public enum StockMovementError
{
    None,
    InvalidType,
    InvalidQuantity,
    ProductNotFound,
    InsufficientStock
}

public enum StockMovementQueryError
{
    None,
    InvalidType,
    InvalidDateRange
}
