using SyncStock.Contracts.Products;

namespace SyncStock.Services.Products;

public interface IProductService
{
    Task<IReadOnlyList<ProductResponse>> GetProductsAsync(
        ProductStatusFilter statusFilter = ProductStatusFilter.Active,
        CancellationToken cancellationToken = default);

    Task<ProductResponse?> GetActiveProductByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<CreateProductResult> CreateProductAsync(CreateProductRequest request, CancellationToken cancellationToken = default);
    Task<ProductMutationResult> UpdateProductAsync(
        int id,
        UpdateProductRequest request,
        CancellationToken cancellationToken = default);

    Task<ProductMutationResult> DeactivateProductAsync(int id, CancellationToken cancellationToken = default);
    Task<ProductMutationResult> ReactivateProductAsync(int id, CancellationToken cancellationToken = default);
}

public sealed record CreateProductResult(bool IsDuplicateCodigo, ProductResponse? Product);

public sealed record ProductMutationResult(ProductMutationError Error, ProductResponse? Product = null);

public enum ProductMutationError
{
    None,
    ProductNotFound,
    DuplicateCodigo
}

public enum ProductStatusFilter
{
    Active,
    Inactive,
    All
}
