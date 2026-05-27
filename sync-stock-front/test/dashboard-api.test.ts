import { fetchDashboardSummary } from "@/lib/dashboard-api"
import { jsonResponse } from "@/test/auth-helpers"

const dashboardPayload = {
  totalProducts: 1,
  lowStockProducts: 0,
  monthlyMovementCount: 0,
  activeSuppliers: 1,
  totalStockItems: 5,
  totalStockValue: 50,
  averageMovementsPerDay: 0,
  recentMovements: [],
  monthlyMovements: [],
  categoryStock: [],
}

describe("dashboard-api", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("sends optional period filters as query parameters", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse(dashboardPayload),
    )
    vi.stubGlobal("fetch", fetchMock)

    await fetchDashboardSummary({
      from: "2026-05-01",
      to: "2026-05-27",
    })

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/dashboard/summary?from=2026-05-01&to=2026-05-27",
      expect.objectContaining({
        cache: "no-store",
        credentials: "include",
      }),
    )
  })

  it("falls back to the default dashboard error when the response is not json", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response("Server error", {
          status: 503,
          headers: { "content-type": "text/plain" },
        }),
      ),
    )

    await expect(fetchDashboardSummary()).rejects.toMatchObject({
      message: "Nao foi possivel carregar o dashboard.",
      status: 503,
    })
  })

  it("uses a problem title when the api omits detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        jsonResponse(
          {
            title: "Dashboard indisponivel",
          },
          { status: 500 },
        ),
      ),
    )

    await expect(fetchDashboardSummary()).rejects.toThrow("Dashboard indisponivel")
  })
})
