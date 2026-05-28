import React from "react"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ProductsScreen } from "@/components/screens/products-screen"
import { jsonResponse } from "@/test/auth-helpers"

const navigateMock = vi.fn()
const setProductSearchQueryMock = vi.fn()

vi.mock("@/lib/navigation-context", () => ({
  useNavigation: () => {
    const [productSearchQuery, setQueryState] = React.useState("")

    return {
      navigate: navigateMock,
      productSearchQuery,
      setProductSearchQuery: (query: string) => {
        setProductSearchQueryMock(query)
        setQueryState(query)
      },
    }
  },
}))

const activeProduct = {
  id: 1,
  codigo: "PF-001",
  nome: "Pastilha de Freio Dianteira",
  categoria: "Freios",
  marca: "Bosch",
  fornecedor: "Distribuidora Nacional",
  preco: 89.9,
  quantidadeEstoque: 18,
  estoqueMinimo: 10,
  ativo: true,
  statusEstoque: "Normal",
}

const lowStockProduct = {
  id: 2,
  codigo: "FO-002",
  nome: "Filtro de Oleo Motor",
  categoria: "Motor",
  marca: "Mahle",
  fornecedor: "Auto Pecas Brasil",
  preco: 19.5,
  quantidadeEstoque: 4,
  estoqueMinimo: 10,
  ativo: true,
  statusEstoque: "Estoque Baixo",
}

const inactiveProduct = {
  ...activeProduct,
  id: 3,
  codigo: "IN-003",
  nome: "Produto Inativo",
  ativo: false,
}

describe("ProductsScreen", () => {
  beforeEach(() => {
    navigateMock.mockReset()
    setProductSearchQueryMock.mockReset()
    vi.restoreAllMocks()
  })

  it("loads active products from the api and filters by product search", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse([activeProduct, lowStockProduct]))

    vi.stubGlobal("fetch", fetchMock)

    render(<ProductsScreen />)

    expect(screen.getByText("Carregando produtos...")).toBeInTheDocument()

    await waitFor(() =>
      expect(screen.getByText("Pastilha de Freio Dianteira")).toBeInTheDocument(),
    )
    expect(screen.getByText("Filtro de Oleo Motor")).toBeInTheDocument()

    fireEvent.change(
      screen.getByPlaceholderText("Buscar por nome, codigo, marca ou fornecedor..."),
      {
        target: { value: "Filtro" },
      },
    )

    expect(setProductSearchQueryMock).toHaveBeenCalledWith("Filtro")
    expect(screen.queryByText("Pastilha de Freio Dianteira")).not.toBeInTheDocument()
    expect(screen.getByText("Filtro de Oleo Motor")).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/products?status=active",
      expect.objectContaining({
        credentials: "include",
      }),
    )
  })

  it("opens the edit dialog and sends a PUT update", async () => {
    const updatedProduct = {
      ...activeProduct,
      nome: "Pastilha Atualizada",
      marca: "TRW",
    }
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([activeProduct]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse(updatedProduct))

    vi.stubGlobal("fetch", fetchMock)

    render(<ProductsScreen />)

    await waitFor(() =>
      expect(screen.getByText("Pastilha de Freio Dianteira")).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Editar PF-001" }))
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Pastilha Atualizada" },
    })
    fireEvent.change(screen.getByLabelText("Marca"), {
      target: { value: "TRW" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar alteracoes" }))

    await waitFor(() =>
      expect(screen.getByText("Pastilha Atualizada")).toBeInTheDocument(),
    )
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/products/1",
      expect.objectContaining({
        method: "PUT",
        body: expect.stringContaining("Pastilha Atualizada"),
      }),
    )
  })

  it("validates the edit form before sending an update", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([activeProduct]))

    vi.stubGlobal("fetch", fetchMock)

    render(<ProductsScreen />)

    await waitFor(() =>
      expect(screen.getByText("Pastilha de Freio Dianteira")).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Editar PF-001" }))
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar alteracoes" }))

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Preencha todos os campos antes de salvar o produto.",
    )

    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Pastilha de Freio Dianteira" },
    })
    fireEvent.change(screen.getByLabelText("Preco"), {
      target: { value: "-1" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar alteracoes" }))

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Informe preco e quantidades validos.",
    )
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }))

    await waitFor(() =>
      expect(screen.queryByText("Editar Produto")).not.toBeInTheDocument(),
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("shows the api error when editing fails", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([activeProduct]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            title: "Duplicate product code",
            detail: "Ja existe um produto cadastrado com esse codigo.",
          },
          { status: 409 },
        ),
      )

    vi.stubGlobal("fetch", fetchMock)

    render(<ProductsScreen />)

    await waitFor(() =>
      expect(screen.getByText("Pastilha de Freio Dianteira")).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Editar PF-001" }))
    fireEvent.change(screen.getByLabelText("Codigo"), {
      target: { value: "FO-002" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Salvar alteracoes" }))

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Ja existe um produto cadastrado com esse codigo.",
      ),
    )
  })

  it("deactivates an active product and removes it from the active list", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([activeProduct]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse({ ...activeProduct, ativo: false }))

    vi.stubGlobal("fetch", fetchMock)

    render(<ProductsScreen />)

    await waitFor(() =>
      expect(screen.getByText("Pastilha de Freio Dianteira")).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Inativar PF-001" }))

    await waitFor(() =>
      expect(screen.queryByText("Pastilha de Freio Dianteira")).not.toBeInTheDocument(),
    )
    expect(
      screen.getByText("Nenhum produto encontrado com os filtros atuais."),
    ).toBeInTheDocument()
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/products/1/deactivate",
      expect.objectContaining({ method: "PATCH" }),
    )
  })

  it("lists inactive products and reactivates one item", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([inactiveProduct]))
      .mockResolvedValueOnce(jsonResponse({ token: "csrf-token" }))
      .mockResolvedValueOnce(jsonResponse({ ...inactiveProduct, ativo: true }))

    vi.stubGlobal("fetch", fetchMock)

    render(<ProductsScreen />)

    await waitFor(() =>
      expect(
        screen.getByText("Nenhum produto encontrado com os filtros atuais."),
      ).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Inativos" }))

    await waitFor(() =>
      expect(screen.getByText("Produto Inativo")).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Reativar IN-003" }))

    await waitFor(() =>
      expect(screen.queryByText("Produto Inativo")).not.toBeInTheDocument(),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/products?status=inactive",
      expect.objectContaining({
        credentials: "include",
      }),
    )
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/products/3/reactivate",
      expect.objectContaining({ method: "PATCH" }),
    )
  })

  it("reloads the active list when the refresh button is pressed", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([activeProduct]))
      .mockResolvedValueOnce(jsonResponse([]))

    vi.stubGlobal("fetch", fetchMock)

    render(<ProductsScreen />)

    await waitFor(() =>
      expect(screen.getByText("Pastilha de Freio Dianteira")).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole("button", { name: "Atualizar" }))

    await waitFor(() =>
      expect(screen.queryByText("Pastilha de Freio Dianteira")).not.toBeInTheDocument(),
    )
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("shows an inline error when the products api fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        jsonResponse(
          {
            title: "Server error",
            detail: "Nao foi possivel carregar os produtos.",
          },
          { status: 500 },
        ),
      ),
    )

    render(<ProductsScreen />)

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Nao foi possivel carregar os produtos.",
      ),
    )
  })
})
