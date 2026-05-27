using System.ComponentModel.DataAnnotations;

namespace SyncStock.Contracts.Users;

public sealed class UpdateUserPasswordRequest
{
    [Required]
    [StringLength(120, MinimumLength = 6)]
    public string Senha { get; init; } = string.Empty;
}
