namespace SyncStock.Contracts.Reports;

public sealed record ReportMovementResponse(
    int Id,
    int ProductId,
    string ProductCode,
    string ProductName,
    bool ProductActive,
    string Type,
    int Quantity,
    DateTime Date,
    string Observation);
