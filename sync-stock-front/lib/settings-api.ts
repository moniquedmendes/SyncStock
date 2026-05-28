"use client"

import { getCsrfHeaders } from "@/lib/csrf-api"

export interface SettingsData {
  nomeEmpresa: string
  cnpj: string
  endereco: string
  notificacoesEstoqueBaixo: boolean
  relatoriosAutomaticos: boolean
  backupAutomatico: boolean
  modoAuditoria: boolean
}

export class SettingsApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "SettingsApiError"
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

async function parseSettingsResponse(
  response: Response,
  fallback: string,
): Promise<SettingsData> {
  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new SettingsApiError(toErrorMessage(problem, fallback), response.status)
  }

  return (await response.json()) as SettingsData
}

export async function fetchSettings(): Promise<SettingsData> {
  const response = await fetch("/api/settings", {
    cache: "no-store",
    credentials: "include",
  })

  return parseSettingsResponse(response, "Nao foi possivel carregar as configuracoes.")
}

export async function updateSettings(input: SettingsData): Promise<SettingsData> {
  const response = await fetch("/api/settings", {
    method: "PUT",
    cache: "no-store",
    credentials: "include",
    headers: {
      "content-type": "application/json",
      ...(await getCsrfHeaders()),
    },
    body: JSON.stringify(input),
  })

  return parseSettingsResponse(response, "Nao foi possivel salvar as configuracoes.")
}
