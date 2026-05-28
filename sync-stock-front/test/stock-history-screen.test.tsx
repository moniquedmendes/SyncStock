import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { StockHistoryScreen } from "@/components/screens/stock-history-screen"
import { jsonResponse } from "@/test/auth-helpers"

const movementsPayload = [
  {
    id: 10,
    productId: 1,
    productName: "Pastilha de Freio Dianteira",
    type: "Entrada",
    quantity: 5,
    date: "2026-04-29T00:00:00",
    observation: "Compra",
    currentStock: 23,
  },
]

describe("StockHistoryScreen", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("loads movement history from the api", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(movementsPayload))
    vi.stubGlobal("fetch", fetchMock)

    render(<StockHistoryScreen />)

    await screen.findByText("Pastilha de Freio Dianteira")
    expect(screen.getByText("Compra")).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/stock-movements",
      expect.objectContaining({
        credentials: "include",
      }),
    )
  })

  it("applies period filters when consulting history", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(movementsPayload))
    vi.stubGlobal("fetch", fetchMock)

    render(<StockHistoryScreen />)

    await screen.findByText("Pastilha de Freio Dianteira")
    fireEvent.change(screen.getByLabelText("Data Inicial"), {
      target: { value: "2026-04-01" },
    })
    fireEvent.change(screen.getByLabelText("Data Final"), {
      target: { value: "2026-04-30" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Consultar" }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/stock-movements?from=2026-04-01&to=2026-04-30",
        expect.objectContaining({
          credentials: "include",
        }),
      ),
    )
  })
})
