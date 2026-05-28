using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using SyncStock.Backend.Tests.Infrastructure;
using SyncStock.Contexts;
using SyncStock.Models;

namespace SyncStock.Backend.Tests;

public sealed class ApiReportsFlowTests : IClassFixture<SyncStockWebApplicationFactory>
{
    private readonly SyncStockWebApplicationFactory _factory;

    public ApiReportsFlowTests(SyncStockWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Reports_endpoint_requires_an_authenticated_user()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var response = await client.GetAsync("/api/reports/stock-movements");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Reports_filter_movements_by_period_and_keep_inactive_history()
    {
        var today = new DateTime(2026, 5, 20);
        await SeedReportsDataAsync(today);
        using var client = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync(
            "/api/reports/stock-movements?from=2026-05-20&to=2026-05-20");
        var payload = await response.Content.ReadFromJsonAsync<List<ApiReportMovement>>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(payload);
        Assert.Collection(
            payload!,
            item =>
            {
                Assert.Equal("Produto Historico Inativo", item.ProductName);
                Assert.False(item.ProductActive);
                Assert.Equal("Saida", item.Type);
            },
            item =>
            {
                Assert.Equal("Pastilha de Freio Dianteira", item.ProductName);
                Assert.True(item.ProductActive);
                Assert.Equal("Entrada", item.Type);
            });
    }

    [Fact]
    public async Task Stock_summary_uses_the_same_period_as_movements()
    {
        var today = new DateTime(2026, 5, 20);
        await SeedReportsDataAsync(today);
        using var client = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync(
            "/api/reports/stock-summary?from=2026-05-20&to=2026-05-20");
        var payload = await response.Content.ReadFromJsonAsync<ApiReportSummary>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(payload);
        Assert.Equal(14, payload!.TotalStockItems);
        Assert.Equal(240m, payload.TotalStockValue);
        Assert.Equal(1, payload.LowStockProducts);
        Assert.Equal(2, payload.TotalMovements);
        Assert.Equal(7, payload.EntryQuantity);
        Assert.Equal(3, payload.ExitQuantity);
        Assert.Equal(2m, payload.AverageMovementsPerDay);
    }

    [Fact]
    public async Task Csv_export_respects_period_filters()
    {
        var today = new DateTime(2026, 5, 20);
        await SeedReportsDataAsync(today);
        using var client = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync(
            "/api/reports/export.csv?from=2026-05-20&to=2026-05-20");
        var csv = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.StartsWith("Data,Produto,Codigo,Tipo,Quantidade,Observacao,Produto Ativo", csv);
        Assert.Contains("Pastilha de Freio Dianteira", csv);
        Assert.Contains("Produto Historico Inativo", csv);
        Assert.DoesNotContain("Compra anterior", csv);
        Assert.Contains("text/csv", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Csv_export_returns_header_when_period_has_no_movements()
    {
        var today = new DateTime(2026, 5, 20);
        await SeedReportsDataAsync(today);
        using var client = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync(
            "/api/reports/export.csv?from=2026-06-01&to=2026-06-02");
        var csv = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(
            "Data,Produto,Codigo,Tipo,Quantidade,Observacao,Produto Ativo\r\n",
            csv);
    }

    [Fact]
    public async Task Reports_reject_invalid_period()
    {
        using var client = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync(
            "/api/reports/stock-summary?from=2026-05-21&to=2026-05-20");
        var payload = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Periodo invalido", payload, StringComparison.OrdinalIgnoreCase);
    }

    private async Task SeedReportsDataAsync(DateTime today)
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();

        context.Movimentacoes.RemoveRange(context.Movimentacoes);
        context.Produtos.RemoveRange(context.Produtos);
        await context.SaveChangesAsync();

        var brakePad = new Produto
        {
            Codigo = "PF-001",
            Nome = "Pastilha de Freio Dianteira",
            Categoria = "Freios",
            Marca = "Bosch",
            Fornecedor = "Distribuidora Nacional",
            Preco = 10m,
            QuantidadeEstoque = 4,
            EstoqueMinimo = 5,
            Ativo = true
        };
        var oilFilter = new Produto
        {
            Codigo = "FO-002",
            Nome = "Filtro de Oleo Motor",
            Categoria = "Motor",
            Marca = "Mahle",
            Fornecedor = "Auto Pecas Brasil",
            Preco = 20m,
            QuantidadeEstoque = 10,
            EstoqueMinimo = 5,
            Ativo = true
        };
        var inactiveProduct = new Produto
        {
            Codigo = "IN-003",
            Nome = "Produto Historico Inativo",
            Categoria = "Motor",
            Marca = "Sem Marca",
            Fornecedor = "Distribuidora Nacional",
            Preco = 99m,
            QuantidadeEstoque = 99,
            EstoqueMinimo = 1,
            Ativo = false
        };

        context.Produtos.AddRange(brakePad, oilFilter, inactiveProduct);
        await context.SaveChangesAsync();

        context.Movimentacoes.AddRange(
            new Movimentacao
            {
                ProdutoId = brakePad.Id,
                Tipo = "Entrada",
                Quantidade = 7,
                Data = today.AddHours(10),
                Observacao = "Reposicao"
            },
            new Movimentacao
            {
                ProdutoId = inactiveProduct.Id,
                Tipo = "Saida",
                Quantidade = 3,
                Data = today.AddHours(11),
                Observacao = "Baixa historica"
            },
            new Movimentacao
            {
                ProdutoId = oilFilter.Id,
                Tipo = "Entrada",
                Quantidade = 2,
                Data = today.AddDays(-10),
                Observacao = "Compra anterior"
            });
        await context.SaveChangesAsync();
    }

    private async Task<HttpClient> CreateAuthenticatedClientAsync()
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var loginResponse = await client.PostAsJsonAsync("/api/auth/login", new
        {
            login = "admin",
            senha = "admin123"
        });

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
        return client;
    }

    private sealed record ApiReportMovement(
        int Id,
        int ProductId,
        string ProductCode,
        string ProductName,
        bool ProductActive,
        string Type,
        int Quantity,
        DateTime Date,
        string Observation);

    private sealed record ApiReportSummary(
        int TotalStockItems,
        decimal TotalStockValue,
        int LowStockProducts,
        int TotalMovements,
        int EntryQuantity,
        int ExitQuantity,
        decimal AverageMovementsPerDay);
}
