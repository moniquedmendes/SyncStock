using System.Globalization;
using System.Text;
using Microsoft.EntityFrameworkCore;
using SyncStock.Contexts;
using SyncStock.Contracts.Reports;
using SyncStock.Models;

namespace SyncStock.Services.Reports;

public sealed class ReportsService : IReportsService
{
    private const string EntryType = "Entrada";
    private const string ExitType = "Saida";
    private const string CsvHeader =
        "Data,Produto,Codigo,Tipo,Quantidade,Observacao,Produto Ativo";

    private readonly EstoqueContext _context;

    public ReportsService(EstoqueContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<ReportMovementResponse>> GetMovementsAsync(
        DateOnly? from = null,
        DateOnly? to = null,
        string? type = null,
        int? productId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedType = NormalizeType(type);
        return await BuildMovementQuery(from, to, normalizedType, productId)
            .Include(movement => movement.Produto)
            .OrderByDescending(movement => movement.Data)
            .ThenByDescending(movement => movement.Id)
            .Select(movement => new ReportMovementResponse(
                movement.Id,
                movement.ProdutoId,
                movement.Produto.Codigo,
                movement.Produto.Nome,
                movement.Produto.Ativo,
                movement.Tipo,
                movement.Quantidade,
                movement.Data,
                movement.Observacao))
            .ToListAsync(cancellationToken);
    }

    public async Task<ReportSummaryResponse> GetSummaryAsync(
        DateOnly? from = null,
        DateOnly? to = null,
        CancellationToken cancellationToken = default)
    {
        var activeProducts = await _context.Produtos
            .AsNoTracking()
            .Where(product => product.Ativo)
            .Select(product => new ProductStockSnapshot(
                product.Preco,
                product.QuantidadeEstoque,
                product.EstoqueMinimo))
            .ToListAsync(cancellationToken);

        var movements = await BuildMovementQuery(from, to)
            .Select(movement => new MovementSummarySnapshot(
                movement.Data,
                movement.Tipo,
                movement.Quantidade))
            .ToListAsync(cancellationToken);

        var activeMovementDays = movements
            .Select(movement => movement.Date.Date)
            .Distinct()
            .Count();
        var averageMovementsPerDay = activeMovementDays == 0
            ? 0m
            : Math.Round((decimal)movements.Count / activeMovementDays, 2);

        return new ReportSummaryResponse(
            activeProducts.Sum(product => product.Stock),
            activeProducts.Sum(product => product.Price * product.Stock),
            activeProducts.Count(product => product.Stock <= product.MinimumStock),
            movements.Count,
            movements
                .Where(movement => movement.Type == EntryType)
                .Sum(movement => movement.Quantity),
            movements
                .Where(movement => movement.Type == ExitType)
                .Sum(movement => movement.Quantity),
            averageMovementsPerDay);
    }

    public async Task<string> ExportMovementsCsvAsync(
        DateOnly? from = null,
        DateOnly? to = null,
        string? type = null,
        int? productId = null,
        CancellationToken cancellationToken = default)
    {
        var movements = await GetMovementsAsync(
            from,
            to,
            type,
            productId,
            cancellationToken);
        var builder = new StringBuilder();

        builder.Append(CsvHeader);
        builder.Append("\r\n");

        foreach (var movement in movements)
        {
            builder.AppendJoin(
                ',',
                Escape(movement.Date.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture)),
                Escape(movement.ProductName),
                Escape(movement.ProductCode),
                Escape(movement.Type),
                movement.Quantity.ToString(CultureInfo.InvariantCulture),
                Escape(movement.Observation),
                movement.ProductActive ? "Sim" : "Nao");
            builder.Append("\r\n");
        }

        return builder.ToString();
    }

    private IQueryable<Movimentacao> BuildMovementQuery(
        DateOnly? from,
        DateOnly? to,
        string? normalizedType = null,
        int? productId = null)
    {
        var query = _context.Movimentacoes.AsNoTracking();

        if (from.HasValue)
        {
            var fromDate = from.Value.ToDateTime(TimeOnly.MinValue);
            query = query.Where(movement => movement.Data >= fromDate);
        }

        if (to.HasValue)
        {
            var toDateExclusive = to.Value.ToDateTime(TimeOnly.MinValue).AddDays(1);
            query = query.Where(movement => movement.Data < toDateExclusive);
        }

        if (!string.IsNullOrWhiteSpace(normalizedType))
        {
            query = query.Where(movement => movement.Tipo == normalizedType);
        }

        if (productId.HasValue)
        {
            query = query.Where(movement => movement.ProdutoId == productId.Value);
        }

        return query;
    }

    public static string? NormalizeType(string? type)
    {
        if (string.IsNullOrWhiteSpace(type))
        {
            return null;
        }

        return type.Trim().ToLowerInvariant() switch
        {
            "entrada" => EntryType,
            "entry" => EntryType,
            "saida" => ExitType,
            "saída" => ExitType,
            "exit" => ExitType,
            _ => string.Empty
        };
    }

    private static string Escape(string? value)
    {
        var normalized = value ?? string.Empty;
        return normalized.Contains('"') || normalized.Contains(',') || normalized.Contains('\n')
            ? $"\"{normalized.Replace("\"", "\"\"")}\""
            : normalized;
    }

    private sealed record ProductStockSnapshot(
        decimal Price,
        int Stock,
        int MinimumStock);

    private sealed record MovementSummarySnapshot(
        DateTime Date,
        string Type,
        int Quantity);
}
