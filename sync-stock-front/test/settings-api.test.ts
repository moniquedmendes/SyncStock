import { fetchSettings, updateSettings } from "@/lib/settings-api"
import { jsonResponse } from "@/test/auth-helpers"

const settingsPayload = {
  nomeEmpresa: "Sync Stock Brasil LTDA",
  cnpj: "12.345.678/0001-90",
  endereco: "Rua das Industrias, 1500 - SP",
  notificacoesEstoqueBaixo: true,
  relatoriosAutomaticos: true,
  backupAutomatico: true,
  modoAuditoria: false,
}

describe("settings api", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("loads settings with credentials", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(settingsPayload))
    vi.stubGlobal("fetch", fetchMock)

    await fetchSettings()

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/settings",
      expect.objectContaining({ credentials: "include" }),
    )
  })

  it("updates settings with JSON body", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(settingsPayload))
    vi.stubGlobal("fetch", fetchMock)

    await updateSettings(settingsPayload)

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/settings",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify(settingsPayload),
      }),
    )
  })

  it("uses problem details for errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        jsonResponse({ detail: "Falha ao salvar configuracoes." }, { status: 500 }),
      ),
    )

    await expect(updateSettings(settingsPayload)).rejects.toThrow(
      "Falha ao salvar configuracoes.",
    )
  })
})
