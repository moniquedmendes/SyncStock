import {
  deactivateProduct,
  fetchProducts,
  reactivateProduct,
  updateProduct,
} from "@/lib/products-api"
import { jsonResponse } from "@/test/auth-helpers"

const productPayload = {
  id: 1,
  codigo: "PF-001",
  nome: "Pastilha de Freio",
  categoria: "Freios",
  marca: "Bosch",
  fornecedor: "Distribuidora Nacional",
  preco: 89.9,
  quantidadeEstoque: 18,
  estoqueMinimo: 10,
  ativo: true,
  statusEstoque: "Normal",
}

const updatePayload = {
  codigo: "PF-002",
  nome: "Pastilha Atualizada",
  categoria: "Freios",
  marca: "TRW",
  fornecedor: "Auto Pecas Brasil",
  preco: 120,
  quantidadeEstoque: 14,
  estoqueMinimo: 6,
}

describe("products api", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("sends the status filter as a query parameter", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([]))
    vi.stubGlobal("fetch", fetchMock)

    await fetchProducts({ status: "inactive" })

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/products?status=inactive",
      expect.objectContaining({
        credentials: "include",
      }),
    )
  })

  it("sends product mutation requests to the expected endpoints", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockImplementation(async () => jsonResponse(productPayload))
    vi.stubGlobal("fetch", fetchMock)

    await updateProduct(1, updatePayload)
    await deactivateProduct(1)
    await reactivateProduct(1)

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/auth/csrf",
      expect.objectContaining({ credentials: "include" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/products/1",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify(updatePayload),
        headers: expect.any(Headers),
      }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/products/1/deactivate",
      expect.objectContaining({ method: "PATCH" }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "/api/products/1/reactivate",
      expect.objectContaining({ method: "PATCH" }),
    )
    const headers = (fetchMock.mock.calls[1][1] as RequestInit).headers as Headers
    expect(headers.get("X-CSRF-TOKEN")).toBe("csrf-token")
  })

  it("uses problem details for mutation errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
        .mockResolvedValueOnce(
          jsonResponse(
            {
              title: "Duplicate product code",
              detail: "Ja existe um produto cadastrado com esse codigo.",
            },
            { status: 409 },
          ),
        ),
    )

    await expect(updateProduct(1, updatePayload)).rejects.toThrow(
      "Ja existe um produto cadastrado com esse codigo.",
    )
  })
})
