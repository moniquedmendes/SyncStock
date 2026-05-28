using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using SyncStock.Backend.Tests.Infrastructure;
using SyncStock.Contexts;
using SyncStock.Models;

namespace SyncStock.Backend.Tests;

public sealed class ApiSecurityFlowTests : IClassFixture<SyncStockWebApplicationFactory>
{
    private readonly SyncStockWebApplicationFactory _factory;

    public ApiSecurityFlowTests(SyncStockWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Authenticated_mutation_without_csrf_token_is_rejected()
    {
        await ResetDataAsync();
        using var client = await CreateAuthenticatedClientAsync();

        var response = await client.PostAsJsonAsync("/api/products", ValidProductPayload());
        var payload = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("CSRF", payload, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Authenticated_mutation_with_csrf_token_is_accepted()
    {
        await ResetDataAsync();
        using var client = await CreateAuthenticatedClientAsync();
        await AddCsrfHeaderAsync(client);

        var response = await client.PostAsJsonAsync("/api/products", ValidProductPayload());

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Operator_cannot_create_products()
    {
        await ResetDataAsync();
        await CreateUserAsync("Operador", "operador", "operador123", "Operador");
        using var client = await CreateAuthenticatedClientAsync("operador", "operador123");
        await AddCsrfHeaderAsync(client);

        var response = await client.PostAsJsonAsync("/api/products", ValidProductPayload());

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Validation_errors_return_predictable_problem_details()
    {
        await ResetDataAsync();
        using var client = await CreateAuthenticatedClientAsync();
        await AddCsrfHeaderAsync(client);

        var response = await client.PostAsJsonAsync("/api/products", new
        {
            codigo = "",
            nome = "",
            categoria = "",
            marca = "",
            fornecedor = "",
            preco = -1,
            quantidadeEstoque = -1,
            estoqueMinimo = -1
        });
        var payload = await response.Content.ReadFromJsonAsync<ApiValidationProblem>();

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.NotNull(payload);
        Assert.Equal("Validation failed", payload!.Title);
        Assert.Contains("codigo", payload.Errors.Keys, StringComparer.OrdinalIgnoreCase);
    }

    private static object ValidProductPayload()
    {
        return new
        {
            codigo = $"SEG-{Guid.NewGuid():N}"[..10],
            nome = "Produto Seguro",
            categoria = "Seguranca",
            marca = "SyncStock",
            fornecedor = "Fornecedor Seguro",
            preco = 10m,
            quantidadeEstoque = 5,
            estoqueMinimo = 1
        };
    }

    private async Task AddCsrfHeaderAsync(HttpClient client)
    {
        await ApiTestCsrf.AddHeaderAsync(client);
    }

    private async Task ResetDataAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();

        context.Movimentacoes.RemoveRange(context.Movimentacoes);
        context.Produtos.RemoveRange(context.Produtos);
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

    private async Task<HttpClient> CreateAuthenticatedClientAsync(
        string login = "admin",
        string senha = "admin123")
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
        return client;
    }

    private sealed record ApiValidationProblem(
        string Title,
        Dictionary<string, string[]> Errors);
}
