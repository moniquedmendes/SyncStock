namespace SyncStock.Models;

public class SystemSettings
{
    public int Id { get; set; }
    public string NomeEmpresa { get; set; } = string.Empty;
    public string Cnpj { get; set; } = string.Empty;
    public string Endereco { get; set; } = string.Empty;
    public bool NotificacoesEstoqueBaixo { get; set; }
    public bool RelatoriosAutomaticos { get; set; }
    public bool BackupAutomatico { get; set; }
    public bool ModoAuditoria { get; set; }
}
