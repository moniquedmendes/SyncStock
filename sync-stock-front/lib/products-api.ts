"use client"

import { getCsrfHeaders } from "@/lib/csrf-api"

export interface Product {
  id: number
  codigo: string
  nome: string
  categoria: string
  marca: string
  fornecedor: string
  preco: number
  quantidadeEstoque: number
  estoqueMinimo: number
  ativo: boolean
  statusEstoque: string
}

export type ProductStatusFilter = "active" | "inactive" | "all"

export interface FetchProductsFilters {
  status?: ProductStatusFilter
}

export interface CreateProductInput {
  codigo: string
  nome: string
  categoria: string
  marca: string
  fornecedor: string
  preco: number
  quantidadeEstoque: number
  estoqueMinimo: number
}

export type UpdateProductInput = CreateProductInput

export class ProductsApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ProductsApiError"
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

function toProductsUrl(filters: FetchProductsFilters = {}): string {
  const params = new URLSearchParams()

  if (filters.status) {
    params.set("status", filters.status)
  }

  const query = params.toString()
  return query ? `/api/products?${query}` : "/api/products"
}

export async function fetchProducts(
  filters: FetchProductsFilters = {},
): Promise<Product[]> {
  const response = await fetch(toProductsUrl(filters), {
    cache: "no-store",
    credentials: "include",
  })

  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new ProductsApiError(
      toErrorMessage(problem, "Nao foi possivel carregar os produtos."),
      response.status,
    )
  }

  return (await response.json()) as Product[]
}

async function sendProductMutation(
  url: string,
  fallbackMessage: string,
  init: RequestInit,
): Promise<Product> {
  const headers = new Headers(init.headers)
  for (const [name, value] of Object.entries(await getCsrfHeaders())) {
    headers.set(name, value)
  }

  const response = await fetch(url, {
    cache: "no-store",
    credentials: "include",
    ...init,
    headers,
  })

  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new ProductsApiError(
      toErrorMessage(problem, fallbackMessage),
      response.status,
    )
  }

  return (await response.json()) as Product
}

export async function createProduct(input: CreateProductInput): Promise<Product> {
  return sendProductMutation("/api/products", "Nao foi possivel salvar o produto.", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export async function updateProduct(
  id: number,
  input: UpdateProductInput,
): Promise<Product> {
  return sendProductMutation(
    `/api/products/${id}`,
    "Nao foi possivel atualizar o produto.",
    {
      method: "PUT",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(input),
    },
  )
}

export async function deactivateProduct(id: number): Promise<Product> {
  return sendProductMutation(
    `/api/products/${id}/deactivate`,
    "Nao foi possivel inativar o produto.",
    {
      method: "PATCH",
    },
  )
}

export async function reactivateProduct(id: number): Promise<Product> {
  return sendProductMutation(
    `/api/products/${id}/reactivate`,
    "Nao foi possivel reativar o produto.",
    {
      method: "PATCH",
    },
  )
}
