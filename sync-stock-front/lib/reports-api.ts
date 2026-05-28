"use client"

export interface ReportFilters {
  from?: string
  to?: string
}

export interface ReportSummary {
  totalStockItems: number
  totalStockValue: number
  lowStockProducts: number
  totalMovements: number
  entryQuantity: number
  exitQuantity: number
  averageMovementsPerDay: number
}

export interface ReportMovement {
  id: number
  productId: number
  productCode: string
  productName: string
  productActive: boolean
  type: "Entrada" | "Saida"
  quantity: number
  date: string
  observation: string
}

interface ProblemPayload {
  title?: string
  detail?: string
}

export class ReportsApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ReportsApiError"
    this.status = status
  }
}

function buildQuery(filters: ReportFilters) {
  const params = new URLSearchParams()
  if (filters.from) {
    params.set("from", filters.from)
  }
  if (filters.to) {
    params.set("to", filters.to)
  }

  const query = params.toString()
  return query ? `?${query}` : ""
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

function toErrorMessage(problem: ProblemPayload | null, fallback: string) {
  return problem?.detail ?? problem?.title ?? fallback
}

async function parseJson<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new ReportsApiError(toErrorMessage(problem, fallback), response.status)
  }

  return (await response.json()) as T
}

export async function fetchReportSummary(
  filters: ReportFilters,
): Promise<ReportSummary> {
  const response = await fetch(`/api/reports/stock-summary${buildQuery(filters)}`, {
    cache: "no-store",
    credentials: "include",
  })

  return parseJson<ReportSummary>(response, "Nao foi possivel carregar o resumo.")
}

export async function fetchReportMovements(
  filters: ReportFilters,
): Promise<ReportMovement[]> {
  const response = await fetch(`/api/reports/stock-movements${buildQuery(filters)}`, {
    cache: "no-store",
    credentials: "include",
  })

  return parseJson<ReportMovement[]>(
    response,
    "Nao foi possivel carregar as movimentacoes.",
  )
}

export async function downloadReportCsv(filters: ReportFilters): Promise<Blob> {
  const response = await fetch(`/api/reports/export.csv${buildQuery(filters)}`, {
    cache: "no-store",
    credentials: "include",
  })

  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new ReportsApiError(
      toErrorMessage(problem, "Nao foi possivel exportar o CSV."),
      response.status,
    )
  }

  return response.blob()
}
