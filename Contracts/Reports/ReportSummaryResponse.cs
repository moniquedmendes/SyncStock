namespace SyncStock.Contracts.Reports;

public sealed record ReportSummaryResponse(
    int TotalStockItems,
    decimal TotalStockValue,
    int LowStockProducts,
    int TotalMovements,
    int EntryQuantity,
    int ExitQuantity,
    decimal AverageMovementsPerDay);
