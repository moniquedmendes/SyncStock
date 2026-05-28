using SyncStock.Contracts.Users;

namespace SyncStock.Services.Users;

public interface IUserService
{
    Task<IReadOnlyList<UserResponse>> GetUsersAsync(CancellationToken cancellationToken = default);
    Task<UserResponse?> GetUserAsync(int id, CancellationToken cancellationToken = default);
    Task<UserMutationResult> CreateUserAsync(CreateUserRequest request, CancellationToken cancellationToken = default);
    Task<UserMutationResult> UpdateUserAsync(int id, UpdateUserRequest request, CancellationToken cancellationToken = default);
    Task<UserMutationResult> UpdateCurrentUserAsync(int id, UpdateCurrentUserRequest request, CancellationToken cancellationToken = default);
    Task<UserMutationResult> ActivateUserAsync(int id, CancellationToken cancellationToken = default);
    Task<UserMutationResult> DeactivateUserAsync(int id, int currentUserId, CancellationToken cancellationToken = default);
    Task<UserMutationResult> UpdatePasswordAsync(int id, UpdateUserPasswordRequest request, CancellationToken cancellationToken = default);
}

public sealed record UserMutationResult(UserMutationError Error, UserResponse? User = null);

public enum UserMutationError
{
    None,
    UserNotFound,
    DuplicateLogin,
    InvalidProfile,
    CannotDeactivateCurrentUser
}
