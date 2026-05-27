using Microsoft.EntityFrameworkCore;
using SyncStock.Contexts;
using SyncStock.Contracts.Settings;
using SyncStock.Models;

namespace SyncStock.Services.Settings;

public sealed class SettingsService : ISettingsService
{
    private static readonly SemaphoreSlim SettingsGate = new(1, 1);

    private readonly EstoqueContext _context;

    public SettingsService(EstoqueContext context)
    {
        _context = context;
    }

    public async Task<SettingsResponse> GetSettingsAsync(CancellationToken cancellationToken = default)
    {
        return ToResponse(await GetOrCreateSettingsAsync(cancellationToken));
    }

    public async Task<SettingsResponse> UpdateSettingsAsync(
        UpdateSettingsRequest request,
        CancellationToken cancellationToken = default)
    {
        var settings = await GetOrCreateSettingsAsync(cancellationToken);

        settings.NomeEmpresa = request.NomeEmpresa.Trim();
        settings.Cnpj = request.Cnpj.Trim();
        settings.Endereco = request.Endereco.Trim();
        settings.NotificacoesEstoqueBaixo = request.NotificacoesEstoqueBaixo;
        settings.RelatoriosAutomaticos = request.RelatoriosAutomaticos;
        settings.BackupAutomatico = request.BackupAutomatico;
        settings.ModoAuditoria = request.ModoAuditoria;

        await _context.SaveChangesAsync(cancellationToken);
        return ToResponse(settings);
    }

    private async Task<SystemSettings> GetOrCreateSettingsAsync(CancellationToken cancellationToken)
    {
        await SettingsGate.WaitAsync(cancellationToken);
        try
        {
            var settingsRows = await _context.SystemSettings
                .OrderBy(item => item.Id)
                .ToListAsync(cancellationToken);

            if (settingsRows.Count == 0)
            {
                var settings = CreateDefaultSettings();
                _context.SystemSettings.Add(settings);
                await _context.SaveChangesAsync(cancellationToken);
                return settings;
            }

            var canonical = settingsRows[0];
            if (settingsRows.Count > 1)
            {
                _context.SystemSettings.RemoveRange(settingsRows.Skip(1));
                await _context.SaveChangesAsync(cancellationToken);
            }

            return canonical;
        }
        finally
        {
            SettingsGate.Release();
        }
    }

    private static SettingsResponse ToResponse(SystemSettings settings)
    {
        return new SettingsResponse(
            settings.NomeEmpresa,
            settings.Cnpj,
            settings.Endereco,
            settings.NotificacoesEstoqueBaixo,
            settings.RelatoriosAutomaticos,
            settings.BackupAutomatico,
            settings.ModoAuditoria);
    }

    private static SystemSettings CreateDefaultSettings()
    {
        return new SystemSettings
        {
            NomeEmpresa = "Sync Stock Brasil LTDA",
            Cnpj = "12.345.678/0001-90",
            Endereco = "Rua das Industrias, 1500 - SP",
            NotificacoesEstoqueBaixo = true,
            RelatoriosAutomaticos = true,
            BackupAutomatico = true,
            ModoAuditoria = false
        };
    }
}
