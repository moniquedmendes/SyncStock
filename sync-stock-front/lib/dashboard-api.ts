"use client"

export interface DashboardMovement {
  id: number
  productId: number
  productCode: string
  productName: string
  type: "Entrada" | "Saida"
  quantity: number
  date: string
  observation: string
}

export interface DashboardMonthlyMovement {
  month: string
  entries: number
  exits: number
}

export interface DashboardCategoryStock {
  category: string
  quantity: number
}

export interface DashboardSummary {
  totalProducts: number
  lowStockProducts: number
  monthlyMovementCount: number
  activeSuppliers: number
  totalStockItems: number
  totalStockValue: number
  averageMovementsPerDay: number
  recentMovements: DashboardMovement[]
  monthlyMovements: DashboardMonthlyMovement[]
  categoryStock: DashboardCategoryStock[]
}

export interface DashboardSummaryFilters {
  from?: string
  to?: string
}

export class DashboardApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "DashboardApiError"
    this.status = status
  }
}

interface ProblemPayload {
  title?: string
  detail?: string
}

async function readProblemPayload(response: Response): Promise<ProblemPayload | null> {
  const contentType = response.headers.get("content-type") ?? ""
  if (!contentType.includes("application/json")) {
    return null
  }

  try {
    return (await response.json()) as ProblemPayload
  } catch {
    return null
  }
}

function buildDashboardSummaryUrl(filters: DashboardSummaryFilters = {}) {
  const searchParams = new URLSearchParams()
  if (filters.from) {
    searchParams.set("from", filters.from)
  }
  if (filters.to) {
    searchParams.set("to", filters.to)
  }

  const queryString = searchParams.toString()
  return queryString
    ? `/api/dashboard/summary?${queryString}`
    : "/api/dashboard/summary"
}

export async function fetchDashboardSummary(
  filters: DashboardSummaryFilters = {},
): Promise<DashboardSummary> {
  const response = await fetch(buildDashboardSummaryUrl(filters), {
    cache: "no-store",
    credentials: "include",
  })

  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new DashboardApiError(
      problem?.detail ?? problem?.title ?? "Nao foi possivel carregar o dashboard.",
      response.status,
    )
  }

  return (await response.json()) as DashboardSummary
}
