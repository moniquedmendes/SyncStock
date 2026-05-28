import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ReportsScreen } from "@/components/screens/reports-screen"
import { jsonResponse } from "@/test/auth-helpers"

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Bar: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  CartesianGrid: () => <div />,
  Tooltip: () => <div />,
}))

const summaryPayload = {
  totalStockItems: 14,
  totalStockValue: 240,
  lowStockProducts: 1,
  totalMovements: 2,
  entryQuantity: 7,
  exitQuantity: 3,
  averageMovementsPerDay: 2,
}

const movementsPayload = [
  {
    id: 2,
    productId: 3,
    productCode: "IN-003",
    productName: "Produto Historico Inativo",
    productActive: false,
    type: "Saida",
    quantity: 3,
    date: "2026-05-20T11:00:00",
    observation: "Baixa historica",
  },
  {
    id: 1,
    productId: 1,
    productCode: "PF-001",
    productName: "Pastilha de Freio Dianteira",
    productActive: true,
    type: "Entrada",
    quantity: 7,
    date: "2026-05-20T10:00:00",
    observation: "Reposicao",
  },
]

describe("ReportsScreen", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:reports-csv"),
      revokeObjectURL: vi.fn(),
    })
  })

  it("generates a real report from the api using the selected period", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(summaryPayload))
      .mockResolvedValueOnce(jsonResponse(movementsPayload))
    vi.stubGlobal("fetch", fetchMock)

    render(<ReportsScreen />)

    fireEvent.change(screen.getByLabelText("Data Inicial"), {
      target: { value: "2026-05-20" },
    })
    fireEvent.change(screen.getByLabelText("Data Final"), {
      target: { value: "2026-05-20" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Gerar Relatorio" }))

    await waitFor(() =>
      expect(screen.getByText("Produto Historico Inativo")).toBeInTheDocument(),
    )
    expect(screen.getByText("Total de Movimentacoes")).toBeInTheDocument()
    expect(screen.getByText("R$ 240,00")).toBeInTheDocument()
    expect(screen.getByText("Inativo")).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/reports/stock-summary?from=2026-05-20&to=2026-05-20",
      expect.objectContaining({ credentials: "include" }),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/reports/stock-movements?from=2026-05-20&to=2026-05-20",
      expect.objectContaining({ credentials: "include" }),
    )
  })

  it("exports csv with the same selected filters", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(summaryPayload))
      .mockResolvedValueOnce(jsonResponse(movementsPayload))
      .mockResolvedValueOnce(new Response("Data,Produto\r\n", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)

    render(<ReportsScreen />)

    fireEvent.change(screen.getByLabelText("Data Inicial"), {
      target: { value: "2026-05-20" },
    })
    fireEvent.change(screen.getByLabelText("Data Final"), {
      target: { value: "2026-05-20" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Gerar Relatorio" }))

    await waitFor(() =>
      expect(screen.getByText("Pastilha de Freio Dianteira")).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Exportar CSV" }))

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "CSV exportado com sucesso.",
      ),
    )
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/reports/export.csv?from=2026-05-20&to=2026-05-20",
      expect.objectContaining({ credentials: "include" }),
    )
  })

  it("shows an empty state when the generated period has no movements", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          ...summaryPayload,
          totalMovements: 0,
          entryQuantity: 0,
          exitQuantity: 0,
          averageMovementsPerDay: 0,
        }),
      )
      .mockResolvedValueOnce(jsonResponse([]))
    vi.stubGlobal("fetch", fetchMock)

    render(<ReportsScreen />)

    fireEvent.click(screen.getByRole("button", { name: "Gerar Relatorio" }))

    await waitFor(() =>
      expect(screen.getByText("Nenhuma movimentacao no periodo.")).toBeInTheDocument(),
    )
  })

  it("shows api errors inline", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        jsonResponse(
          {
            title: "Periodo invalido",
            detail: "Periodo invalido: data inicial maior que data final.",
          },
          { status: 400 },
        ),
      ),
    )

    render(<ReportsScreen />)

    fireEvent.change(screen.getByLabelText("Data Inicial"), {
      target: { value: "2026-05-21" },
    })
    fireEvent.change(screen.getByLabelText("Data Final"), {
      target: { value: "2026-05-20" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Gerar Relatorio" }))

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Periodo invalido"),
    )
  })
})
