namespace SyncStock.Contracts.StockMovements;

public sealed record StockMovementListItemResponse(
    int Id,
    int ProductId,
    string ProductName,
    string Type,
    int Quantity,
    DateTime Date,
    string Observation,
    int CurrentStock);
