"use client"

import { getCsrfHeaders } from "@/lib/csrf-api"

export type UserProfile = "Admin" | "Operador"

export interface User {
  id: number
  nome: string
  login: string
  perfil: UserProfile
  ativo: boolean
  criadoEm: string
}

export interface CreateUserInput {
  nome: string
  login: string
  senha: string
  perfil: UserProfile
}

export interface UpdateUserInput {
  nome: string
  login: string
  perfil: UserProfile
}

export interface UpdateCurrentUserInput {
  nome: string
  login: string
}

export class UsersApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "UsersApiError"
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

async function sendUserRequest<T>(
  url: string,
  fallbackMessage: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.method && init.method !== "GET") {
    for (const [name, value] of Object.entries(await getCsrfHeaders())) {
      headers.set(name, value)
    }
  }

  const response = await fetch(url, {
    cache: "no-store",
    credentials: "include",
    ...init,
    headers,
  })

  if (!response.ok) {
    const problem = await readProblemPayload(response)
    throw new UsersApiError(toErrorMessage(problem, fallbackMessage), response.status)
  }

  return (await response.json()) as T
}

export async function fetchUsers(): Promise<User[]> {
  return sendUserRequest<User[]>("/api/users", "Nao foi possivel carregar os usuarios.")
}

export async function fetchCurrentUserProfile(): Promise<User> {
  return sendUserRequest<User>("/api/users/me", "Nao foi possivel carregar sua conta.")
}

export async function createUser(input: CreateUserInput): Promise<User> {
  return sendUserRequest<User>("/api/users", "Nao foi possivel salvar o usuario.", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export async function updateCurrentUser(input: UpdateCurrentUserInput): Promise<User> {
  return sendUserRequest<User>("/api/users/me", "Nao foi possivel atualizar sua conta.", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export async function updateUser(id: number, input: UpdateUserInput): Promise<User> {
  return sendUserRequest<User>(`/api/users/${id}`, "Nao foi possivel atualizar o usuario.", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export async function activateUser(id: number): Promise<User> {
  return sendUserRequest<User>(`/api/users/${id}/activate`, "Nao foi possivel ativar o usuario.", {
    method: "PATCH",
  })
}

export async function deactivateUser(id: number): Promise<User> {
  return sendUserRequest<User>(
    `/api/users/${id}/deactivate`,
    "Nao foi possivel inativar o usuario.",
    {
      method: "PATCH",
    },
  )
}

export async function updateUserPassword(id: number, senha: string): Promise<User> {
  return sendUserRequest<User>(`/api/users/${id}/password`, "Nao foi possivel atualizar a senha.", {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({ senha }),
  })
}

export async function updateCurrentUserPassword(senha: string): Promise<User> {
  return sendUserRequest<User>(
    "/api/users/me/password",
    "Nao foi possivel atualizar sua senha.",
    {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ senha }),
    },
  )
}
