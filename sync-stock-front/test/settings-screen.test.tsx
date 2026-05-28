import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { SettingsScreen } from "@/components/screens/settings-screen"
import { jsonResponse } from "@/test/auth-helpers"

const currentUserMock = {
  nome: "Administrador",
  login: "admin",
  perfil: "Admin",
}

const settingsPayload = {
  nomeEmpresa: "Sync Stock Brasil LTDA",
  cnpj: "12.345.678/0001-90",
  endereco: "Rua das Industrias, 1500 - SP",
  notificacoesEstoqueBaixo: true,
  relatoriosAutomaticos: true,
  backupAutomatico: true,
  modoAuditoria: false,
}

const resizeObserverMock = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

vi.mock("@/lib/navigation-context", () => ({
  useNavigation: () => ({
    currentUser: currentUserMock,
  }),
}))

describe("SettingsScreen", () => {
  beforeEach(() => {
    currentUserMock.perfil = "Admin"
    vi.restoreAllMocks()
    vi.stubGlobal("ResizeObserver", resizeObserverMock)
  })

  it("loads settings from the api", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(settingsPayload)),
    )

    render(<SettingsScreen />)

    expect(screen.getByText("Carregando configuracoes...")).toBeInTheDocument()

    await waitFor(() =>
      expect(screen.getByDisplayValue("Sync Stock Brasil LTDA")).toBeInTheDocument(),
    )
    expect(screen.getByDisplayValue("12.345.678/0001-90")).toBeInTheDocument()
  })

  it("blocks non-admin users from accessing settings", () => {
    currentUserMock.perfil = "Operador"
    const fetchMock = vi.fn<typeof fetch>()
    vi.stubGlobal("fetch", fetchMock)

    render(<SettingsScreen />)

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Acesso restrito a administradores.",
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("saves updated settings and shows success", async () => {
    const updatedPayload = {
      ...settingsPayload,
      nomeEmpresa: "Sync Stock Academy",
      notificacoesEstoqueBaixo: false,
      backupAutomatico: false,
      modoAuditoria: true,
    }
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(settingsPayload))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse(updatedPayload))
    vi.stubGlobal("fetch", fetchMock)

    render(<SettingsScreen />)

    await waitFor(() =>
      expect(screen.getByDisplayValue("Sync Stock Brasil LTDA")).toBeInTheDocument(),
    )

    fireEvent.change(screen.getByLabelText("Nome da Empresa"), {
      target: { value: "Sync Stock Academy" },
    })
    fireEvent.click(
      screen.getByRole("switch", { name: "Notificacoes de estoque baixo" }),
    )
    fireEvent.click(screen.getByRole("switch", { name: "Backup automatico" }))
    fireEvent.click(screen.getByRole("switch", { name: "Modo de auditoria" }))
    fireEvent.click(screen.getByRole("button", { name: "Salvar Alteracoes" }))

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Configuracoes salvas com sucesso.",
      ),
    )
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/settings",
      expect.objectContaining({
        method: "PUT",
        body: expect.stringContaining("Sync Stock Academy"),
      }),
    )
  })

  it("discards local changes and reloads persisted values", async () => {
    const reloadedPayload = {
      ...settingsPayload,
      nomeEmpresa: "Empresa Recarregada",
    }
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(settingsPayload))
      .mockResolvedValueOnce(jsonResponse(reloadedPayload))
    vi.stubGlobal("fetch", fetchMock)

    render(<SettingsScreen />)

    await waitFor(() =>
      expect(screen.getByDisplayValue("Sync Stock Brasil LTDA")).toBeInTheDocument(),
    )

    fireEvent.change(screen.getByLabelText("Nome da Empresa"), {
      target: { value: "Rascunho Local" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Descartar Alteracoes" }))
    expect(screen.getByDisplayValue("Sync Stock Brasil LTDA")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Recarregar" }))
    await waitFor(() =>
      expect(screen.getByDisplayValue("Empresa Recarregada")).toBeInTheDocument(),
    )
  })

  it("shows inline error when settings api fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        jsonResponse({ detail: "Falha ao carregar configuracoes." }, { status: 500 }),
      ),
    )

    render(<SettingsScreen />)

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Falha ao carregar configuracoes.",
      ),
    )
  })
})
