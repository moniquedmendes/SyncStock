"use client"

import { getCsrfHeaders } from "@/lib/csrf-api"

export type StockMovementType = "Entrada" | "Saida"

export interface CreateStockMovementInput {
  productId: number
  type: StockMovementType
  quantity: number
  date: string
  observation: string
}

export interface StockMovement {
  id: number
  productId: number
  productName: string
  type: StockMovementType
  quantity: number
  date: string
  observation: string
  resultingStock: number
}

export interface StockMovementListItem {
  id: number
  productId: number
  productName: string
  type: StockMovementType
  quantity: number
  date: string
  observation: string
  currentStock: number
}

export interface StockMovementFilters {
  from?: string
  to?: string
  type?: StockMovementType | "all"
  productId?: number
}

export class StockMovementsApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "StockMovementsApiError"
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

function toErrorMessage(problem: ProblemPayload | null, fallback: string): string {
  return problem?.detail ?? problem?.title ?? fallback
}

export async function fetchStockMovements(
  filters: StockMovementFilters = {},
): Promise<StockMovementListItem[]> {
  const params = new URLSearchParams()
  if (filters.from) {
    params.set("from", filters.from)
  }
  if (filters.to) {
    params.set("to", filters.to)
  }
  if (filters.type && filters.type !== "all") {
    params.set("type", filters.type)
  }
  if (filters.productId) {
    params.set("productId", String(filters.productId))
  }

  const response = await fetch(
    `/api/stock-movements${params.size > 0 ? `?${params.toString()}` : ""}`,
    {
      cache: "no-store",
      credentials: "include",
    },
  )

  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new StockMovementsApiError(
      toErrorMessage(problem, "Nao foi possivel carregar as movimentacoes."),
      response.status,
    )
  }

  return (await response.json()) as StockMovementListItem[]
}

export async function createStockMovement(
  input: CreateStockMovementInput,
): Promise<StockMovement> {
  const response = await fetch("/api/stock-movements", {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: {
      "content-type": "application/json",
      ...(await getCsrfHeaders()),
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new StockMovementsApiError(
      toErrorMessage(problem, "Nao foi possivel registrar a movimentacao."),
      response.status,
    )
  }

  return (await response.json()) as StockMovement
}
