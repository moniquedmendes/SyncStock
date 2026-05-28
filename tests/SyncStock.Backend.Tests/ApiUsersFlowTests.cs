using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SyncStock.Backend.Tests.Infrastructure;
using SyncStock.Contexts;
using SyncStock.Models;

namespace SyncStock.Backend.Tests;

public sealed class ApiUsersFlowTests : IClassFixture<SyncStockWebApplicationFactory>
{
    private readonly SyncStockWebApplicationFactory _factory;

    public ApiUsersFlowTests(SyncStockWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Admin_user_can_list_users()
    {
        await SeedUsersAsync(
        [
            NewUser("Admin Geral", "admin", "Admin"),
            NewUser("Operador Um", "operador", "Operador")
        ]);
        using var client = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var response = await client.GetAsync("/api/users");
        var payload = await response.Content.ReadFromJsonAsync<List<ApiUserResponse>>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(payload);
        Assert.Equal(2, payload!.Count);
        Assert.Equal("admin", payload[0].Login);
        Assert.True(payload[0].Ativo);
    }

    [Fact]
    public async Task Operator_user_cannot_manage_users()
    {
        await SeedUsersAsync([NewUser("Operador Um", "operador", "Operador")]);
        using var client = await CreateAuthenticatedClientAsync("operador");

        var response = await client.GetAsync("/api/users");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Create_user_hashes_password_and_rejects_duplicate_login()
    {
        await SeedUsersAsync([NewUser("Admin Geral", "admin", "Admin")]);
        using var client = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var createdResponse = await client.PostAsJsonAsync("/api/users", new
        {
            nome = "Maria Operadora",
            login = "MARIA",
            senha = "senha123",
            perfil = "Operador"
        });
        var duplicateResponse = await client.PostAsJsonAsync("/api/users", new
        {
            nome = "Maria Duplicada",
            login = "maria",
            senha = "senha123",
            perfil = "Operador"
        });

        Assert.Equal(HttpStatusCode.Created, createdResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, duplicateResponse.StatusCode);

        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Usuario>>();
        var persisted = await context.Usuarios.SingleAsync(user => user.Login == "maria");

        Assert.True(persisted.Ativo);
        Assert.NotEqual("senha123", persisted.Senha);
        Assert.Equal(
            PasswordVerificationResult.Success,
            passwordHasher.VerifyHashedPassword(persisted, persisted.Senha, "senha123"));
    }

    [Fact]
    public async Task Inactive_user_cannot_login()
    {
        await SeedUsersAsync([NewUser("Operador Inativo", "operador", "Operador", active: false)]);
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var response = await client.PostAsJsonAsync("/api/auth/login", new
        {
            login = "operador",
            senha = "admin123"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_normalizes_user_login_before_authentication()
    {
        await SeedUsersAsync([NewUser("Operador Um", "operador", "Operador")]);
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var response = await client.PostAsJsonAsync("/api/auth/login", new
        {
            login = " OPERADOR ",
            senha = "admin123"
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Admin_can_update_activate_and_deactivate_other_users()
    {
        var admin = NewUser("Admin Geral", "admin", "Admin");
        var user = NewUser("Operador Um", "operador", "Operador");
        await SeedUsersAsync([admin, user]);
        using var client = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var updateResponse = await client.PutAsJsonAsync($"/api/users/{user.Id}", new
        {
            nome = "Operador Atualizado",
            login = "operador.atualizado",
            perfil = "Operador"
        });
        var deactivateResponse = await client.PatchAsync($"/api/users/{user.Id}/deactivate", content: null);
        var activateResponse = await client.PatchAsync($"/api/users/{user.Id}/activate", content: null);
        var selfDeactivateResponse = await client.PatchAsync($"/api/users/{admin.Id}/deactivate", content: null);

        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, deactivateResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, activateResponse.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, selfDeactivateResponse.StatusCode);

        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();
        var persisted = await context.Usuarios.SingleAsync(item => item.Id == user.Id);

        Assert.Equal("operador.atualizado", persisted.Login);
        Assert.True(persisted.Ativo);
    }

    [Fact]
    public async Task Admin_can_reset_user_password()
    {
        var admin = NewUser("Admin Geral", "admin", "Admin");
        var user = NewUser("Operador Um", "operador", "Operador");
        await SeedUsersAsync([admin, user]);
        using var client = await CreateAuthenticatedClientAsync(includeCsrf: true);

        var response = await client.PatchAsJsonAsync($"/api/users/{user.Id}/password", new
        {
            senha = "novaSenha123"
        });
        var loginClient = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });
        var loginResponse = await loginClient.PostAsJsonAsync("/api/auth/login", new
        {
            login = "operador",
            senha = "novaSenha123"
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
    }

    [Fact]
    public async Task Operator_can_update_own_basic_info_and_password_without_changing_profile()
    {
        var admin = NewUser("Admin Geral", "admin", "Admin");
        var user = NewUser("Operador Um", "operador", "Operador");
        await SeedUsersAsync([admin, user]);
        using var client = await CreateAuthenticatedClientAsync("operador", includeCsrf: true);

        var updateResponse = await client.PutAsJsonAsync("/api/users/me", new
        {
            nome = "Operador Atualizado",
            login = " OPERADOR.NOVO ",
            perfil = "Admin",
            ativo = false
        });
        var updated = await updateResponse.Content.ReadFromJsonAsync<ApiUserResponse>();
        var meResponse = await client.GetAsync("/api/auth/me");
        var currentUser = await meResponse.Content.ReadFromJsonAsync<ApiCurrentUserResponse>();
        var passwordResponse = await client.PatchAsJsonAsync("/api/users/me/password", new
        {
            senha = "novaSenha123"
        });

        using var loginClient = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });
        var loginResponse = await loginClient.PostAsJsonAsync("/api/auth/login", new
        {
            login = "operador.novo",
            senha = "novaSenha123"
        });

        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);
        Assert.NotNull(updated);
        Assert.Equal("Operador Atualizado", updated!.Nome);
        Assert.Equal("operador.novo", updated.Login);
        Assert.Equal("Operador", updated.Perfil);
        Assert.True(updated.Ativo);
        Assert.Equal(HttpStatusCode.OK, meResponse.StatusCode);
        Assert.NotNull(currentUser);
        Assert.Equal("Operador Atualizado", currentUser!.Nome);
        Assert.Equal("operador.novo", currentUser.Login);
        Assert.Equal("Operador", currentUser.Perfil);
        Assert.Equal(HttpStatusCode.OK, passwordResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);

        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();
        var persisted = await context.Usuarios.SingleAsync(item => item.Id == user.Id);

        Assert.Equal("Operador", persisted.Perfil);
        Assert.True(persisted.Ativo);
    }

    [Fact]
    public async Task Operator_cannot_manage_other_users_or_deactivate_accounts()
    {
        var admin = NewUser("Admin Geral", "admin", "Admin");
        var user = NewUser("Operador Um", "operador", "Operador");
        await SeedUsersAsync([admin, user]);
        using var client = await CreateAuthenticatedClientAsync("operador", includeCsrf: true);

        var updateAdminResponse = await client.PutAsJsonAsync($"/api/users/{admin.Id}", new
        {
            nome = "Admin Alterado",
            login = "admin.alterado",
            perfil = "Admin"
        });
        var deactivateSelfResponse = await client.PatchAsync($"/api/users/{user.Id}/deactivate", content: null);

        Assert.Equal(HttpStatusCode.Forbidden, updateAdminResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, deactivateSelfResponse.StatusCode);
    }

    private async Task SeedUsersAsync(IReadOnlyCollection<Usuario> users)
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<EstoqueContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Usuario>>();

        context.Usuarios.RemoveRange(context.Usuarios);
        await context.SaveChangesAsync();

        foreach (var user in users)
        {
            user.Senha = passwordHasher.HashPassword(user, "admin123");
        }

        context.Usuarios.AddRange(users);
        await context.SaveChangesAsync();
    }

    private static Usuario NewUser(
        string name,
        string login,
        string profile,
        bool active = true)
    {
        return new Usuario
        {
            Nome = name,
            Login = login,
            Senha = string.Empty,
            Perfil = profile,
            Ativo = active,
            CriadoEm = DateTimeOffset.UtcNow
        };
    }

    private async Task<HttpClient> CreateAuthenticatedClientAsync(
        string login = "admin",
        bool includeCsrf = false)
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var loginResponse = await client.PostAsJsonAsync("/api/auth/login", new
        {
            login,
            senha = "admin123"
        });

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
        if (includeCsrf)
        {
            await ApiTestCsrf.AddHeaderAsync(client);
        }

        return client;
    }

    private sealed record ApiUserResponse(
        int Id,
        string Nome,
        string Login,
        string Perfil,
        bool Ativo,
        DateTimeOffset CriadoEm);

    private sealed record ApiCurrentUserResponse(string Nome, string Login, string Perfil);
}
