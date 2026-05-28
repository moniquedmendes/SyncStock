using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using SyncStock.Backend.Tests.Infrastructure;
using SyncStock.Contexts;
using SyncStock.Models;

namespace SyncStock.Backend.Tests;

public sealed class ApiSettingsFlowTests : IClassFixture<SyncStockWebApplicationFactory>
{
    private readonly SyncStockWebApplicationFactory _factory;

    public ApiSettingsFlowTests(SyncStockWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Settings_endpoint_requires_authentication()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var response = await client.GetAsync("/api/settings");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Settings_endpoint_forbids_operator_users()
    {
        await ResetUsersAndSettingsAsync();
        await CreateUserAsync("Operador Estoque", "operador", "operador123", "Operador");
        using var client = await CreateAuthenticatedClientAsync("operador", "operador123");

        var response = await client.GetAsync("/api/settings");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Settings_endpoint_returns_default_settings_when_no_row_exists()
    {
        await ResetUsersAndSettingsAsync();
        using var client = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var response = await client.GetAsync("/api/settings");
        var payload = await response.Content.ReadFromJsonAsync<ApiSettingsResponse>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(payload);
        Assert.Equal("Sync Stock Brasil LTDA", payload!.NomeEmpresa);
        Assert.True(payload.NotificacoesEstoqueBaixo);
        Assert.False(payload.ModoAuditoria);
    }

    [Fact]
    public async Task Admin_can_update_and_reload_persisted_settings()
    {
        await ResetUsersAndSettingsAsync();
        using var client = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var updateResponse = await client.PutAsJsonAsync("/api/settings", new
        {
            nomeEmpresa = "Sync Stock Academy",
            cnpj = "98.765.432/0001-10",
            endereco = "Av. Principal, 500 - Curitiba",
            notificacoesEstoqueBaixo = false,
            relatoriosAutomaticos = true,
            backupAutomatico = false,
            modoAuditoria = true
        });
        var getResponse = await client.GetAsync("/api/settings");
        var payload = await getResponse.Content.ReadFromJsonAsync<ApiSettingsResponse>();

        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        Assert.NotNull(payload);
        Assert.Equal("Sync Stock Academy", payload!.NomeEmpresa);
        Assert.Equal("98.765.432/0001-10", payload.Cnpj);
        Assert.False(payload.NotificacoesEstoqueBaixo);
        Assert.False(payload.BackupAutomatico);
        Assert.True(payload.ModoAuditoria);
    }

    [Fact]
    public async Task Update_settings_validates_required_fields()
    {
        await ResetUsersAndSettingsAsync();
        using var client = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var response = await client.PutAsJsonAsync("/api/settings", new
        {
            nomeEmpresa = "",
            cnpj = "98.765.432/0001-10",
            endereco = "Av. Principal, 500 - Curitiba",
            notificacoesEstoqueBaixo = false,
            relatoriosAutomaticos = true,
            backupAutomatico = false,
            modoAuditoria = true
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_settings_rejects_whitespace_only_fields()
    {
        await ResetUsersAndSettingsAsync();
        using var client = await CreateAuthenticatedClientAsync();

        var response = await client.PutAsJsonAsync("/api/settings", new
        {
            nomeEmpresa = "   ",
            cnpj = "98.765.432/0001-10",
            endereco = "Av. Principal, 500 - Curitiba",
            notificacoesEstoqueBaixo = false,
            relatoriosAutomaticos = true,
            backupAutomatico = false,
            modoAuditoria = true
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private async Task ResetUsersAndSettingsAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();

        context.Usuarios.RemoveRange(context.Usuarios);
        context.SystemSettings.RemoveRange(context.SystemSettings);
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

    private sealed record ApiSettingsResponse(
        string NomeEmpresa,
        string Cnpj,
        string Endereco,
        bool NotificacoesEstoqueBaixo,
        bool RelatoriosAutomaticos,
        bool BackupAutomatico,
        bool ModoAuditoria);
}
