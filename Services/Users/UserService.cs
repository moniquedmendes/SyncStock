using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SyncStock.Contexts;
using SyncStock.Contracts.Users;
using SyncStock.Models;

namespace SyncStock.Services.Users;

public sealed class UserService : IUserService
{
    private const string AdminProfile = "Admin";
    private const string OperatorProfile = "Operador";

    private readonly EstoqueContext _context;
    private readonly IPasswordHasher<Usuario> _passwordHasher;

    public UserService(EstoqueContext context, IPasswordHasher<Usuario> passwordHasher)
    {
        _context = context;
        _passwordHasher = passwordHasher;
    }

    public async Task<IReadOnlyList<UserResponse>> GetUsersAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .OrderByDescending(user => user.Ativo)
            .ThenBy(user => user.Nome)
            .Select(user => ToResponse(user))
            .ToListAsync(cancellationToken);
    }

    public async Task<UserResponse?> GetUserAsync(int id, CancellationToken cancellationToken = default)
    {
        var user = await _context.Usuarios
            .AsNoTracking()
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);

        return user is null ? null : ToResponse(user);
    }

    public async Task<UserMutationResult> CreateUserAsync(
        CreateUserRequest request,
        CancellationToken cancellationToken = default)
    {
        var normalizedLogin = NormalizeLogin(request.Login);
        var normalizedProfile = NormalizeProfile(request.Perfil);

        if (normalizedProfile is null)
        {
            return new UserMutationResult(UserMutationError.InvalidProfile);
        }

        if (await LoginExistsAsync(normalizedLogin, ignoredUserId: null, cancellationToken))
        {
            return new UserMutationResult(UserMutationError.DuplicateLogin);
        }

        var user = new Usuario
        {
            Nome = request.Nome.Trim(),
            Login = normalizedLogin,
            Senha = string.Empty,
            Perfil = normalizedProfile,
            Ativo = true,
            CriadoEm = DateTimeOffset.UtcNow
        };
        user.Senha = _passwordHasher.HashPassword(user, request.Senha);

        _context.Usuarios.Add(user);
        await _context.SaveChangesAsync(cancellationToken);

        return new UserMutationResult(UserMutationError.None, ToResponse(user));
    }

    public async Task<UserMutationResult> UpdateUserAsync(
        int id,
        UpdateUserRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await _context.Usuarios.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (user is null)
        {
            return new UserMutationResult(UserMutationError.UserNotFound);
        }

        var normalizedLogin = NormalizeLogin(request.Login);
        var normalizedProfile = NormalizeProfile(request.Perfil);

        if (normalizedProfile is null)
        {
            return new UserMutationResult(UserMutationError.InvalidProfile);
        }

        if (await LoginExistsAsync(normalizedLogin, id, cancellationToken))
        {
            return new UserMutationResult(UserMutationError.DuplicateLogin);
        }

        user.Nome = request.Nome.Trim();
        user.Login = normalizedLogin;
        user.Perfil = normalizedProfile;

        await _context.SaveChangesAsync(cancellationToken);
        return new UserMutationResult(UserMutationError.None, ToResponse(user));
    }

    public async Task<UserMutationResult> UpdateCurrentUserAsync(
        int id,
        UpdateCurrentUserRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await _context.Usuarios.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (user is null)
        {
            return new UserMutationResult(UserMutationError.UserNotFound);
        }

        var normalizedLogin = NormalizeLogin(request.Login);
        if (await LoginExistsAsync(normalizedLogin, id, cancellationToken))
        {
            return new UserMutationResult(UserMutationError.DuplicateLogin);
        }

        user.Nome = request.Nome.Trim();
        user.Login = normalizedLogin;

        await _context.SaveChangesAsync(cancellationToken);
        return new UserMutationResult(UserMutationError.None, ToResponse(user));
    }

    public async Task<UserMutationResult> ActivateUserAsync(int id, CancellationToken cancellationToken = default)
    {
        return await SetUserActiveStateAsync(id, active: true, currentUserId: null, cancellationToken);
    }

    public async Task<UserMutationResult> DeactivateUserAsync(
        int id,
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        return await SetUserActiveStateAsync(id, active: false, currentUserId, cancellationToken);
    }

    public async Task<UserMutationResult> UpdatePasswordAsync(
        int id,
        UpdateUserPasswordRequest request,
        CancellationToken cancellationToken = default)
    {
        var user = await _context.Usuarios.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (user is null)
        {
            return new UserMutationResult(UserMutationError.UserNotFound);
        }

        user.Senha = _passwordHasher.HashPassword(user, request.Senha);
        await _context.SaveChangesAsync(cancellationToken);

        return new UserMutationResult(UserMutationError.None, ToResponse(user));
    }

    private async Task<UserMutationResult> SetUserActiveStateAsync(
        int id,
        bool active,
        int? currentUserId,
        CancellationToken cancellationToken)
    {
        var user = await _context.Usuarios.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (user is null)
        {
            return new UserMutationResult(UserMutationError.UserNotFound);
        }

        if (!active && currentUserId == id)
        {
            return new UserMutationResult(UserMutationError.CannotDeactivateCurrentUser);
        }

        user.Ativo = active;
        await _context.SaveChangesAsync(cancellationToken);

        return new UserMutationResult(UserMutationError.None, ToResponse(user));
    }

    private async Task<bool> LoginExistsAsync(
        string normalizedLogin,
        int? ignoredUserId,
        CancellationToken cancellationToken)
    {
        return await _context.Usuarios.AnyAsync(
            user => user.Login == normalizedLogin && (!ignoredUserId.HasValue || user.Id != ignoredUserId),
            cancellationToken);
    }

    private static UserResponse ToResponse(Usuario user)
    {
        return new UserResponse(
            user.Id,
            user.Nome,
            user.Login,
            user.Perfil,
            user.Ativo,
            user.CriadoEm);
    }

    private static string NormalizeLogin(string login)
    {
        return login.Trim().ToLowerInvariant();
    }

    private static string? NormalizeProfile(string profile)
    {
        return profile.Trim().ToLowerInvariant() switch
        {
            "admin" => AdminProfile,
            "administrador" => AdminProfile,
            "operador" => OperatorProfile,
            _ => null
        };
    }
}
