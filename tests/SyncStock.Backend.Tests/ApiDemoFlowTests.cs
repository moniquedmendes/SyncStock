using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using SyncStock.Backend.Tests.Infrastructure;
using SyncStock.Contexts;
using SyncStock.Models;

namespace SyncStock.Backend.Tests;

public sealed class ApiDemoFlowTests : IClassFixture<SyncStockWebApplicationFactory>
{
    private readonly SyncStockWebApplicationFactory _factory;

    public ApiDemoFlowTests(SyncStockWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Admin_demo_flow_runs_from_login_to_reports_and_permissions()
    {
        await ResetApplicationDataAsync();
        using var adminClient = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var product = await CreateProductAsync(adminClient);
        var updatedProduct = await UpdateProductAsync(adminClient, product.Id);

        await CreateMovementAsync(adminClient, updatedProduct.Id, "Entrada", 10, "Compra inicial");
        await CreateMovementAsync(adminClient, updatedProduct.Id, "Saida", 3, "Venda balcao");

        var history = await adminClient.GetFromJsonAsync<List<ApiMovementListItem>>(
            "/api/stock-movements?from=2026-05-27&to=2026-05-27");
        Assert.NotNull(history);
        Assert.Equal(2, history!.Count);
        Assert.Equal("Saida", history[0].Type);
        Assert.Equal("Pastilha de Freio Premium", history[0].ProductName);

        var reportSummary = await adminClient.GetFromJsonAsync<ApiReportSummary>(
            "/api/reports/stock-summary?from=2026-05-27&to=2026-05-27");
        Assert.NotNull(reportSummary);
        Assert.Equal(2, reportSummary!.TotalMovements);
        Assert.Equal(10, reportSummary.EntryQuantity);
        Assert.Equal(3, reportSummary.ExitQuantity);

        var csvResponse = await adminClient.GetAsync(
            "/api/reports/export.csv?from=2026-05-27&to=2026-05-27");
        var csv = await csvResponse.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, csvResponse.StatusCode);
        Assert.Contains("Pastilha de Freio Premium", csv);
        Assert.Contains("Compra inicial", csv);
        Assert.Contains("Venda balcao", csv);

        var dashboard = await adminClient.GetFromJsonAsync<ApiDashboardSummary>(
            "/api/dashboard/summary?from=2026-05-27&to=2026-05-27");
        Assert.NotNull(dashboard);
        Assert.Equal(1, dashboard!.TotalProducts);
        Assert.Equal(7, dashboard.TotalStockItems);
        Assert.Equal(2, dashboard.MonthlyMovementCount);
        Assert.NotEmpty(dashboard.RecentMovements);

        var deactivated = await adminClient.PatchAsync(
            $"/api/products/{updatedProduct.Id}/deactivate",
            content: null);
        Assert.Equal(HttpStatusCode.OK, deactivated.StatusCode);

        var inactiveProducts = await adminClient.GetFromJsonAsync<List<ApiProduct>>(
            "/api/products?status=inactive");
        Assert.NotNull(inactiveProducts);
        Assert.Contains(inactiveProducts!, item => item.Id == updatedProduct.Id && !item.Ativo);

        var reactivated = await adminClient.PatchAsync(
            $"/api/products/{updatedProduct.Id}/reactivate",
            content: null);
        Assert.Equal(HttpStatusCode.OK, reactivated.StatusCode);

        await CreateOperatorAsync(adminClient);
        using var operatorClient = await CreateAuthenticatedClientAsync(
            login: "operador",
            senha: "operador123",
            includeCsrf: true);
        var forbidden = await operatorClient.PostAsJsonAsync("/api/products", NewProductPayload("OP-001"));
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);

        var settingsResponse = await adminClient.PutAsJsonAsync("/api/settings", new
        {
            nomeEmpresa = "Sync Stock Demo",
            cnpj = "12.345.678/0001-90",
            endereco = "Rua da Demonstracao, 100",
            notificacoesEstoqueBaixo = true,
            relatoriosAutomaticos = true,
            backupAutomatico = true,
            modoAuditoria = true
        });
        var settings = await settingsResponse.Content.ReadFromJsonAsync<ApiSettings>();

        Assert.Equal(HttpStatusCode.OK, settingsResponse.StatusCode);
        Assert.NotNull(settings);
        Assert.Equal("Sync Stock Demo", settings!.NomeEmpresa);
        Assert.True(settings.ModoAuditoria);
    }

    private async Task<ApiProduct> CreateProductAsync(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/products", NewProductPayload("PF-DEMO"));
        var product = await response.Content.ReadFromJsonAsync<ApiProduct>();

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.NotNull(product);
        return product!;
    }

    private async Task<ApiProduct> UpdateProductAsync(HttpClient client, int productId)
    {
        var response = await client.PutAsJsonAsync($"/api/products/{productId}", new
        {
            codigo = "PF-DEMO",
            nome = "Pastilha de Freio Premium",
            categoria = "Freios",
            marca = "Bosch",
            fornecedor = "Distribuidora Nacional",
            preco = 120m,
            quantidadeEstoque = 0,
            estoqueMinimo = 2
        });
        var product = await response.Content.ReadFromJsonAsync<ApiProduct>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(product);
        return product!;
    }

    private static object NewProductPayload(string code)
    {
        return new
        {
            codigo = code,
            nome = "Pastilha de Freio",
            categoria = "Freios",
            marca = "Bosch",
            fornecedor = "Distribuidora Nacional",
            preco = 89.9m,
            quantidadeEstoque = 0,
            estoqueMinimo = 2
        };
    }

    private static async Task CreateMovementAsync(
        HttpClient client,
        int productId,
        string type,
        int quantity,
        string observation)
    {
        var response = await client.PostAsJsonAsync("/api/stock-movements", new
        {
            productId,
            type,
            quantity,
            date = new DateTime(2026, 5, 27, type == "Entrada" ? 9 : 15, 0, 0),
            observation
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    private static async Task CreateOperatorAsync(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/users", new
        {
            nome = "Operador Demo",
            login = "operador",
            senha = "operador123",
            perfil = "Operador"
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    private async Task<HttpClient> CreateAuthenticatedClientAsync(
        string login = "admin",
        string senha = "admin123",
        bool includeCsrf = false)
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var loginResponse = await client.PostAsJsonAsync("/api/auth/login", new
        {
            login,
            senha
        });

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
        if (includeCsrf)
        {
            await ApiTestCsrf.AddHeaderAsync(client);
        }

        return client;
    }

    private async Task ResetApplicationDataAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();

        context.Movimentacoes.RemoveRange(context.Movimentacoes);
        context.Produtos.RemoveRange(context.Produtos);
        context.SystemSettings.RemoveRange(context.SystemSettings);
        context.Usuarios.RemoveRange(context.Usuarios);
        await context.SaveChangesAsync();

        await CreateUserAsync("Administrador", "admin", "admin123", "Admin");
    }

    private async Task CreateUserAsync(string nome, string login, string senha, string perfil)
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Usuario>>();

        var user = new Usuario
        {
            Nome = nome,
            Login = login,
            Senha = string.Empty,
            Perfil = perfil,
            Ativo = true,
            CriadoEm = DateTimeOffset.UtcNow
        };
        user.Senha = passwordHasher.HashPassword(user, senha);

        context.Usuarios.Add(user);
        await context.SaveChangesAsync();
    }

    private sealed record ApiProduct(
        int Id,
        string Codigo,
        string Nome,
        string Categoria,
        string Marca,
        string Fornecedor,
        decimal Preco,
        int QuantidadeEstoque,
        int EstoqueMinimo,
        bool Ativo,
        string StatusEstoque);

    private sealed record ApiMovementListItem(
        int Id,
        int ProductId,
        string ProductName,
        string Type,
        int Quantity,
        DateTime Date,
        string Observation,
        int CurrentStock);

    private sealed record ApiReportSummary(
        int TotalStockItems,
        decimal TotalStockValue,
        int LowStockProducts,
        int TotalMovements,
        int EntryQuantity,
        int ExitQuantity,
        decimal AverageMovementsPerDay);

    private sealed record ApiDashboardSummary(
        int TotalProducts,
        int LowStockProducts,
        int MonthlyMovementCount,
        int ActiveSuppliers,
        int TotalStockItems,
        decimal TotalStockValue,
        decimal AverageMovementsPerDay,
        IReadOnlyList<ApiDashboardMovement> RecentMovements);

    private sealed record ApiDashboardMovement(
        int Id,
        int ProductId,
        string ProductCode,
        string ProductName,
        string Type,
        int Quantity,
        DateTime Date,
        string Observation);

    private sealed record ApiSettings(
        string NomeEmpresa,
        string Cnpj,
        string Endereco,
        bool NotificacoesEstoqueBaixo,
        bool RelatoriosAutomaticos,
        bool BackupAutomatico,
        bool ModoAuditoria);
}
