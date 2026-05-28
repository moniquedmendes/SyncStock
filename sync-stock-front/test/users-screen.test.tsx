import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { UsersScreen } from "@/components/screens/users-screen"
import { jsonResponse } from "@/test/auth-helpers"

const adminUser = {
  id: 1,
  nome: "Admin Geral",
  login: "admin",
  perfil: "Admin",
  ativo: true,
  criadoEm: "2026-05-27T00:00:00Z",
}

const operatorUser = {
  id: 2,
  nome: "Maria Operadora",
  login: "maria",
  perfil: "Operador",
  ativo: true,
  criadoEm: "2026-05-27T00:00:00Z",
}

const inactiveUser = {
  id: 3,
  nome: "Joao Inativo",
  login: "joao",
  perfil: "Operador",
  ativo: false,
  criadoEm: "2026-05-27T00:00:00Z",
}

describe("UsersScreen", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("loads users from the api and filters by search", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([adminUser, operatorUser]))
    vi.stubGlobal("fetch", fetchMock)

    render(<UsersScreen />)

    expect(screen.getByText("Carregando usuarios...")).toBeInTheDocument()

    await waitFor(() => expect(screen.getByText("Admin Geral")).toBeInTheDocument())
    expect(screen.getByText("Maria Operadora")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Buscar usuarios"), {
      target: { value: "maria" },
    })

    expect(screen.queryByText("Admin Geral")).not.toBeInTheDocument()
    expect(screen.getByText("Maria Operadora")).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users",
      expect.objectContaining({ credentials: "include" }),
    )
  })

  it("creates a user from the dialog", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse(operatorUser, { status: 201 }))
    vi.stubGlobal("fetch", fetchMock)

    render(<UsersScreen />)

    await waitFor(() => expect(screen.getByText("Nenhum usuario encontrado.")).toBeInTheDocument())

    fireEvent.click(screen.getByRole("button", { name: "Novo Usuario" }))
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Maria Operadora" },
    })
    fireEvent.change(screen.getByLabelText("Login"), {
      target: { value: "maria" },
    })
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "senha123" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar Usuario" }))

    await waitFor(() => expect(screen.getByText("Maria Operadora")).toBeInTheDocument())
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/users",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("senha123"),
      }),
    )
  })

  it("shows duplicate login errors while creating a user", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            title: "Duplicate user login",
            detail: "Ja existe um usuario cadastrado com esse login.",
          },
          { status: 409 },
        ),
      )
    vi.stubGlobal("fetch", fetchMock)

    render(<UsersScreen />)

    await waitFor(() => expect(screen.getByText("Nenhum usuario encontrado.")).toBeInTheDocument())

    fireEvent.click(screen.getByRole("button", { name: "Novo Usuario" }))
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Maria Operadora" },
    })
    fireEvent.change(screen.getByLabelText("Login"), {
      target: { value: "maria" },
    })
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "senha123" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar Usuario" }))

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Ja existe um usuario cadastrado com esse login.",
      ),
    )
  })

  it("edits a user and optionally resets the password", async () => {
    const updatedUser = {
      ...operatorUser,
      nome: "Maria Atualizada",
    }
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([operatorUser]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse(updatedUser))
      .mockResolvedValueOnce(jsonResponse(updatedUser))
    vi.stubGlobal("fetch", fetchMock)

    render(<UsersScreen />)

    await waitFor(() => expect(screen.getByText("Maria Operadora")).toBeInTheDocument())

    fireEvent.click(screen.getByRole("button", { name: "Editar maria" }))
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Maria Atualizada" },
    })
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "novaSenha123" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar Usuario" }))

    await waitFor(() => expect(screen.getByText("Maria Atualizada")).toBeInTheDocument())
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/users/2",
      expect.objectContaining({ method: "PUT" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "/api/users/2/password",
      expect.objectContaining({ method: "PATCH" }),
    )
  })

  it("activates and deactivates users", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([operatorUser, inactiveUser]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse({ ...operatorUser, ativo: false }))
      .mockResolvedValueOnce(jsonResponse({ ...inactiveUser, ativo: true }))
    vi.stubGlobal("fetch", fetchMock)

    render(<UsersScreen />)

    await waitFor(() => expect(screen.getByText("Maria Operadora")).toBeInTheDocument())

    fireEvent.click(screen.getByRole("button", { name: "Inativar maria" }))
    fireEvent.click(screen.getByRole("button", { name: "Ativar joao" }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4))
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/users/2/deactivate",
      expect.objectContaining({ method: "PATCH" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "/api/users/3/activate",
      expect.objectContaining({ method: "PATCH" }),
    )
  })
})
