using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SyncStock.Contracts.Users;
using SyncStock.Services.Users;

namespace SyncStock.Controllers.Api;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/users")]
public sealed class UsersApiController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersApiController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserResponse>>> GetUsers(CancellationToken cancellationToken)
    {
        return Ok(await _userService.GetUsersAsync(cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<UserResponse>> CreateUser(
        [FromBody] CreateUserRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _userService.CreateUserAsync(request, cancellationToken);
        return ToMutationResponse(result, created: true);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserResponse>> UpdateUser(
        int id,
        [FromBody] UpdateUserRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _userService.UpdateUserAsync(id, request, cancellationToken);
        return ToMutationResponse(result);
    }

    [HttpPatch("{id:int}/activate")]
    public async Task<ActionResult<UserResponse>> ActivateUser(
        int id,
        CancellationToken cancellationToken)
    {
        var result = await _userService.ActivateUserAsync(id, cancellationToken);
        return ToMutationResponse(result);
    }

    [HttpPatch("{id:int}/deactivate")]
    public async Task<ActionResult<UserResponse>> DeactivateUser(
        int id,
        CancellationToken cancellationToken)
    {
        var result = await _userService.DeactivateUserAsync(id, GetCurrentUserId(), cancellationToken);
        return ToMutationResponse(result);
    }

    [HttpPatch("{id:int}/password")]
    public async Task<ActionResult<UserResponse>> UpdatePassword(
        int id,
        [FromBody] UpdateUserPasswordRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _userService.UpdatePasswordAsync(id, request, cancellationToken);
        return ToMutationResponse(result);
    }

    private int GetCurrentUserId()
    {
        return int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }

    private ActionResult<UserResponse> ToMutationResponse(UserMutationResult result, bool created = false)
    {
        return result.Error switch
        {
            UserMutationError.None when created => Created($"/api/users/{result.User!.Id}", result.User),
            UserMutationError.None => Ok(result.User),
            UserMutationError.UserNotFound => NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "User not found",
                Detail = "Usuario nao encontrado."
            }),
            UserMutationError.DuplicateLogin => Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Duplicate user login",
                Detail = "Ja existe um usuario cadastrado com esse login."
            }),
            UserMutationError.InvalidProfile => BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid user profile",
                Detail = "Perfil deve ser Admin ou Operador."
            }),
            UserMutationError.CannotDeactivateCurrentUser => BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Cannot deactivate current user",
                Detail = "Nao e permitido desativar o usuario autenticado."
            }),
            _ => StatusCode(StatusCodes.Status500InternalServerError)
        };
    }
}
