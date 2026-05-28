using System.ComponentModel.DataAnnotations;

namespace SyncStock.Contracts.Users;

public sealed class UpdateCurrentUserRequest
{
    [Required]
    [StringLength(120, MinimumLength = 3)]
    public string Nome { get; init; } = string.Empty;

    [Required]
    [StringLength(80, MinimumLength = 3)]
    public string Login { get; init; } = string.Empty;
}
