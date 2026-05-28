"use client"

interface CsrfResponse {
  token: string
}

let csrfTokenPromise: Promise<string> | null = null

export function resetCsrfToken() {
  csrfTokenPromise = null
}

export async function getCsrfHeaders(): Promise<Record<string, string>> {
  const token = await getCsrfToken()
  return {
    "X-CSRF-TOKEN": token,
  }
}

async function getCsrfToken(): Promise<string> {
  csrfTokenPromise ??= fetch("/api/auth/csrf", {
    cache: "no-store",
    credentials: "include",
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error("Nao foi possivel obter o token CSRF.")
      }

      const payload = (await response.json()) as CsrfResponse
      return payload.token
    })
    .catch((error) => {
      resetCsrfToken()
      throw error
    })

  return csrfTokenPromise
}
