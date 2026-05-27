using System.ComponentModel.DataAnnotations;

namespace SyncStock.Contracts.Settings;

public sealed class UpdateSettingsRequest : IValidatableObject
{
    [Required]
    [StringLength(120, MinimumLength = 2)]
    public string NomeEmpresa { get; init; } = string.Empty;

    [Required]
    [StringLength(30, MinimumLength = 3)]
    public string Cnpj { get; init; } = string.Empty;

    [Required]
    [StringLength(200, MinimumLength = 3)]
    public string Endereco { get; init; } = string.Empty;

    public bool NotificacoesEstoqueBaixo { get; init; }
    public bool RelatoriosAutomaticos { get; init; }
    public bool BackupAutomatico { get; init; }
    public bool ModoAuditoria { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (string.IsNullOrWhiteSpace(NomeEmpresa))
        {
            yield return new ValidationResult(
                "Nome da empresa e obrigatorio.",
                new[] { nameof(NomeEmpresa) });
        }

        if (string.IsNullOrWhiteSpace(Cnpj))
        {
            yield return new ValidationResult(
                "CNPJ e obrigatorio.",
                new[] { nameof(Cnpj) });
        }

        if (string.IsNullOrWhiteSpace(Endereco))
        {
            yield return new ValidationResult(
                "Endereco e obrigatorio.",
                new[] { nameof(Endereco) });
        }
    }
}
