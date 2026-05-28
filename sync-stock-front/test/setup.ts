import "@testing-library/jest-dom/vitest"
import { afterEach } from "vitest"
import { resetCsrfToken } from "@/lib/csrf-api"

afterEach(() => {
  resetCsrfToken()
})
