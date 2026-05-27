using SyncStock.Contracts.Settings;

namespace SyncStock.Services.Settings;

public interface ISettingsService
{
    Task<SettingsResponse> GetSettingsAsync(CancellationToken cancellationToken = default);
    Task<SettingsResponse> UpdateSettingsAsync(UpdateSettingsRequest request, CancellationToken cancellationToken = default);
}
