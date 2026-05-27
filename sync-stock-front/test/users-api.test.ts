import {
  activateUser,
  createUser,
  deactivateUser,
  fetchUsers,
  updateUser,
  updateUserPassword,
} from "@/lib/users-api"
import { jsonResponse } from "@/test/auth-helpers"

const userPayload = {
  id: 1,
  nome: "Maria Operadora",
  login: "maria",
  perfil: "Operador",
  ativo: true,
  criadoEm: "2026-05-27T00:00:00Z",
}

describe("users api", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("loads users with credentials", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([]))
    vi.stubGlobal("fetch", fetchMock)

    await fetchUsers()

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users",
      expect.objectContaining({ credentials: "include" }),
    )
  })

  it("sends user mutation requests to the expected endpoints", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => jsonResponse(userPayload))
    vi.stubGlobal("fetch", fetchMock)

    await createUser({
      nome: "Maria Operadora",
      login: "maria",
      senha: "senha123",
      perfil: "Operador",
    })
    await updateUser(1, {
      nome: "Maria Atualizada",
      login: "maria",
      perfil: "Operador",
    })
    await deactivateUser(1)
    await activateUser(1)
    await updateUserPassword(1, "novaSenha123")

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/users",
      expect.objectContaining({ method: "POST" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/users/1",
      expect.objectContaining({ method: "PUT" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/users/1/deactivate",
      expect.objectContaining({ method: "PATCH" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "/api/users/1/activate",
      expect.objectContaining({ method: "PATCH" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      5,
      "/api/users/1/password",
      expect.objectContaining({ method: "PATCH" }),
    )
  })

  it("uses problem details for user errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        jsonResponse(
          {
            title: "Duplicate user login",
            detail: "Ja existe um usuario cadastrado com esse login.",
          },
          { status: 409 },
        ),
      ),
    )

    await expect(
      createUser({
        nome: "Maria",
        login: "maria",
        senha: "senha123",
        perfil: "Operador",
      }),
    ).rejects.toThrow("Ja existe um usuario cadastrado com esse login.")
  })
})
