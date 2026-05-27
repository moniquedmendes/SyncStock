using System.ComponentModel.DataAnnotations;

namespace SyncStock.Contracts.Users;

public sealed class CreateUserRequest
{
    [Required]
    [StringLength(120, MinimumLength = 3)]
    public string Nome { get; init; } = string.Empty;

    [Required]
    [StringLength(80, MinimumLength = 3)]
    public string Login { get; init; } = string.Empty;

    [Required]
    [StringLength(120, MinimumLength = 6)]
    public string Senha { get; init; } = string.Empty;

    [Required]
    [StringLength(30, MinimumLength = 4)]
    public string Perfil { get; init; } = string.Empty;
}
