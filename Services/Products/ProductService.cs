using Microsoft.EntityFrameworkCore;
using SyncStock.Contexts;
using SyncStock.Contracts.Products;
using SyncStock.Models;

namespace SyncStock.Services.Products;

public sealed class ProductService : IProductService
{
    private readonly EstoqueContext _context;

    public ProductService(EstoqueContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<ProductResponse>> GetProductsAsync(
        ProductStatusFilter statusFilter = ProductStatusFilter.Active,
        CancellationToken cancellationToken = default)
    {
        var query = ApplyStatusFilter(_context.Produtos.AsNoTracking(), statusFilter);

        return await query
            .AsNoTracking()
            .OrderBy(product => product.Nome)
            .Select(product => ToResponse(product))
            .ToListAsync(cancellationToken);
    }

    public async Task<ProductResponse?> GetActiveProductByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _context.Produtos
            .AsNoTracking()
            .Where(product => product.Ativo && product.Id == id)
            .Select(product => ToResponse(product))
            .SingleOrDefaultAsync(cancellationToken);
    }

    public async Task<CreateProductResult> CreateProductAsync(
        CreateProductRequest request,
        CancellationToken cancellationToken = default)
    {
        var normalizedCodigo = request.Codigo.Trim().ToUpperInvariant();

        var duplicateCodigoExists = await _context.Produtos.AnyAsync(
            product => product.Codigo == normalizedCodigo,
            cancellationToken);

        if (duplicateCodigoExists)
        {
            return new CreateProductResult(true, null);
        }

        var product = new Produto
        {
            Codigo = normalizedCodigo,
            Nome = request.Nome.Trim(),
            Categoria = request.Categoria.Trim(),
            Marca = request.Marca.Trim(),
            Fornecedor = request.Fornecedor.Trim(),
            Preco = request.Preco,
            QuantidadeEstoque = request.QuantidadeEstoque,
            EstoqueMinimo = request.EstoqueMinimo,
            Ativo = true
        };

        _context.Produtos.Add(product);
        await _context.SaveChangesAsync(cancellationToken);

        return new CreateProductResult(false, ToResponse(product));
    }

    public async Task<ProductMutationResult> UpdateProductAsync(
        int id,
        UpdateProductRequest request,
        CancellationToken cancellationToken = default)
    {
        var product = await _context.Produtos.SingleOrDefaultAsync(
            item => item.Id == id,
            cancellationToken);

        if (product is null)
        {
            return new ProductMutationResult(ProductMutationError.ProductNotFound);
        }

        var normalizedCodigo = request.Codigo.Trim().ToUpperInvariant();
        var duplicateCodigoExists = await _context.Produtos.AnyAsync(
            item => item.Id != id && item.Codigo == normalizedCodigo,
            cancellationToken);

        if (duplicateCodigoExists)
        {
            return new ProductMutationResult(ProductMutationError.DuplicateCodigo);
        }

        product.Codigo = normalizedCodigo;
        product.Nome = request.Nome.Trim();
        product.Categoria = request.Categoria.Trim();
        product.Marca = request.Marca.Trim();
        product.Fornecedor = request.Fornecedor.Trim();
        product.Preco = request.Preco;
        product.QuantidadeEstoque = request.QuantidadeEstoque;
        product.EstoqueMinimo = request.EstoqueMinimo;

        await _context.SaveChangesAsync(cancellationToken);

        return new ProductMutationResult(ProductMutationError.None, ToResponse(product));
    }

    public async Task<ProductMutationResult> DeactivateProductAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        return await SetProductActiveStateAsync(id, active: false, cancellationToken);
    }

    public async Task<ProductMutationResult> ReactivateProductAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        return await SetProductActiveStateAsync(id, active: true, cancellationToken);
    }

    private async Task<ProductMutationResult> SetProductActiveStateAsync(
        int id,
        bool active,
        CancellationToken cancellationToken)
    {
        var product = await _context.Produtos.SingleOrDefaultAsync(
            item => item.Id == id,
            cancellationToken);

        if (product is null)
        {
            return new ProductMutationResult(ProductMutationError.ProductNotFound);
        }

        product.Ativo = active;
        await _context.SaveChangesAsync(cancellationToken);

        return new ProductMutationResult(ProductMutationError.None, ToResponse(product));
    }

    private static IQueryable<Produto> ApplyStatusFilter(
        IQueryable<Produto> products,
        ProductStatusFilter statusFilter)
    {
        return statusFilter switch
        {
            ProductStatusFilter.Active => products.Where(product => product.Ativo),
            ProductStatusFilter.Inactive => products.Where(product => !product.Ativo),
            ProductStatusFilter.All => products,
            _ => products.Where(product => product.Ativo)
        };
    }

    private static ProductResponse ToResponse(Produto product)
    {
        return new ProductResponse(
            product.Id,
            product.Codigo,
            product.Nome,
            product.Categoria,
            product.Marca,
            product.Fornecedor,
            product.Preco,
            product.QuantidadeEstoque,
            product.EstoqueMinimo,
            product.Ativo,
            product.QuantidadeEstoque <= product.EstoqueMinimo ? "Estoque Baixo" : "Normal");
    }
}
