namespace SyncStock.Contracts.Settings;

public sealed record SettingsResponse(
    string NomeEmpresa,
    string Cnpj,
    string Endereco,
    bool NotificacoesEstoqueBaixo,
    bool RelatoriosAutomaticos,
    bool BackupAutomatico,
    bool ModoAuditoria);
