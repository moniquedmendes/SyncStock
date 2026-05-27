namespace SyncStock.Contracts.Users;

public sealed record UserResponse(
    int Id,
    string Nome,
    string Login,
    string Perfil,
    bool Ativo,
    DateTimeOffset CriadoEm);
