using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SyncStock.Contracts.Products;
using SyncStock.Services.Products;

namespace SyncStock.Controllers.Api;

[ApiController]
[Authorize]
[Route("api/products")]
public sealed class ProductsApiController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsApiController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductResponse>>> GetProducts(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        if (!TryParseStatusFilter(status, out var statusFilter))
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid product status",
                Detail = "Use active, inactive or all."
            });
        }

        var products = await _productService.GetProductsAsync(statusFilter, cancellationToken);
        return Ok(products);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductResponse>> GetProductById(int id, CancellationToken cancellationToken)
    {
        var product = await _productService.GetActiveProductByIdAsync(id, cancellationToken);
        if (product is null)
        {
            return NotFound();
        }

        return Ok(product);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> CreateProduct(
        [FromBody] CreateProductRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _productService.CreateProductAsync(request, cancellationToken);
        if (result.IsDuplicateCodigo)
        {
            return Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Duplicate product code",
                Detail = "Ja existe um produto cadastrado com esse codigo."
            });
        }

        return Created($"/api/products/{result.Product!.Id}", result.Product);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> UpdateProduct(
        int id,
        [FromBody] UpdateProductRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _productService.UpdateProductAsync(id, request, cancellationToken);
        return ToMutationResponse(result);
    }

    [HttpPatch("{id:int}/deactivate")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> DeactivateProduct(
        int id,
        CancellationToken cancellationToken)
    {
        var result = await _productService.DeactivateProductAsync(id, cancellationToken);
        return ToMutationResponse(result);
    }

    [HttpPatch("{id:int}/reactivate")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> ReactivateProduct(
        int id,
        CancellationToken cancellationToken)
    {
        var result = await _productService.ReactivateProductAsync(id, cancellationToken);
        return ToMutationResponse(result);
    }

    private ActionResult<ProductResponse> ToMutationResponse(ProductMutationResult result)
    {
        return result.Error switch
        {
            ProductMutationError.None => Ok(result.Product),
            ProductMutationError.ProductNotFound => NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Product not found",
                Detail = "Produto nao encontrado."
            }),
            ProductMutationError.DuplicateCodigo => Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Duplicate product code",
                Detail = "Ja existe um produto cadastrado com esse codigo."
            }),
            _ => StatusCode(StatusCodes.Status500InternalServerError)
        };
    }

    private static bool TryParseStatusFilter(string? status, out ProductStatusFilter statusFilter)
    {
        switch ((status ?? "active").Trim().ToLowerInvariant())
        {
            case "active":
                statusFilter = ProductStatusFilter.Active;
                return true;
            case "inactive":
                statusFilter = ProductStatusFilter.Inactive;
                return true;
            case "all":
                statusFilter = ProductStatusFilter.All;
                return true;
            default:
                statusFilter = ProductStatusFilter.Active;
                return false;
        }
    }
}
