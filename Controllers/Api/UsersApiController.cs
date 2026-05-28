using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SyncStock.Contracts.Users;
using SyncStock.Services.Users;

namespace SyncStock.Controllers.Api;

[ApiController]
[Authorize]
[Route("api/users")]
public sealed class UsersApiController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersApiController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserResponse>> GetCurrentUser(CancellationToken cancellationToken)
    {
        var user = await _userService.GetUserAsync(GetCurrentUserId(), cancellationToken);
        return user is null
            ? NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "User not found",
                Detail = "Usuario nao encontrado."
            })
            : Ok(user);
    }

    [HttpPut("me")]
    public async Task<ActionResult<UserResponse>> UpdateCurrentUser(
        [FromBody] UpdateCurrentUserRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _userService.UpdateCurrentUserAsync(GetCurrentUserId(), request, cancellationToken);
        if (result.Error == UserMutationError.None)
        {
            await RefreshCurrentUserSessionAsync(result.User!);
        }

        return ToMutationResponse(result);
    }

    [HttpPatch("me/password")]
    public async Task<ActionResult<UserResponse>> UpdateCurrentUserPassword(
        [FromBody] UpdateUserPasswordRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _userService.UpdatePasswordAsync(GetCurrentUserId(), request, cancellationToken);
        return ToMutationResponse(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserResponse>>> GetUsers(CancellationToken cancellationToken)
    {
        return Ok(await _userService.GetUsersAsync(cancellationToken));
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<UserResponse>> CreateUser(
        [FromBody] CreateUserRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _userService.CreateUserAsync(request, cancellationToken);
        return ToMutationResponse(result, created: true);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserResponse>> UpdateUser(
        int id,
        [FromBody] UpdateUserRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _userService.UpdateUserAsync(id, request, cancellationToken);
        return ToMutationResponse(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}/activate")]
    public async Task<ActionResult<UserResponse>> ActivateUser(
        int id,
        CancellationToken cancellationToken)
    {
        var result = await _userService.ActivateUserAsync(id, cancellationToken);
        return ToMutationResponse(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}/deactivate")]
    public async Task<ActionResult<UserResponse>> DeactivateUser(
        int id,
        CancellationToken cancellationToken)
    {
        var result = await _userService.DeactivateUserAsync(id, GetCurrentUserId(), cancellationToken);
        return ToMutationResponse(result);
    }

    [Authorize(Roles = "Admin")]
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

    private async Task RefreshCurrentUserSessionAsync(UserResponse user)
    {
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            CreatePrincipal(user));

        HttpContext.Session.SetString("UsuarioLogado", user.Nome);
        HttpContext.Session.SetString("Perfil", user.Perfil);
    }

    private static ClaimsPrincipal CreatePrincipal(UserResponse user)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Nome),
            new(ClaimTypes.Role, user.Perfil),
            new("login", user.Login)
        };

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        return new ClaimsPrincipal(identity);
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
