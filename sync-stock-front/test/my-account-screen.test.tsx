import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MyAccountScreen } from "@/components/screens/my-account-screen"
import { jsonResponse } from "@/test/auth-helpers"

const refreshCurrentUserMock = vi.hoisted(() => vi.fn())

vi.mock("@/lib/navigation-context", () => ({
  useNavigation: () => ({
    currentUser: { nome: "Maria Operadora", login: "maria", perfil: "Operador" },
    refreshCurrentUser: refreshCurrentUserMock,
  }),
}))

const currentUserPayload = {
  id: 2,
  nome: "Maria Operadora",
  login: "maria",
  perfil: "Operador",
  ativo: true,
  criadoEm: "2026-05-27T00:00:00Z",
}

describe("MyAccountScreen", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    refreshCurrentUserMock.mockReset()
  })

  it("updates only the current user profile and refreshes the session", async () => {
    const updatedUser = {
      ...currentUserPayload,
      nome: "Maria Atualizada",
      login: "maria.atualizada",
    }
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(currentUserPayload))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse(updatedUser))
    vi.stubGlobal("fetch", fetchMock)

    render(<MyAccountScreen />)

    await waitFor(() => expect(screen.getByDisplayValue("Maria Operadora")).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Maria Atualizada" },
    })
    fireEvent.change(screen.getByLabelText("Login"), {
      target: { value: "maria.atualizada" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar perfil" }))

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Perfil atualizado."))
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/users/me",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({
          nome: "Maria Atualizada",
          login: "maria.atualizada",
        }),
      }),
    )
    expect(refreshCurrentUserMock).toHaveBeenCalled()
  })

  it("updates the current user password after local confirmation", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(currentUserPayload))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse(currentUserPayload))
    vi.stubGlobal("fetch", fetchMock)

    render(<MyAccountScreen />)

    await waitFor(() => expect(screen.getByDisplayValue("Maria Operadora")).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "novaSenha123" },
    })
    fireEvent.change(screen.getByLabelText("Confirmar senha"), {
      target: { value: "novaSenha123" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Atualizar senha" }))

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Senha atualizada."))
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/users/me/password",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ senha: "novaSenha123" }),
      }),
    )
  })

  it("blocks mismatched passwords before calling the api", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse(currentUserPayload))
    vi.stubGlobal("fetch", fetchMock)

    render(<MyAccountScreen />)

    await waitFor(() => expect(screen.getByDisplayValue("Maria Operadora")).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "novaSenha123" },
    })
    fireEvent.change(screen.getByLabelText("Confirmar senha"), {
      target: { value: "outraSenha123" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Atualizar senha" }))

    expect(screen.getByRole("alert")).toHaveTextContent("As senhas nao conferem.")
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
