import { fireEvent, render, screen } from "@testing-library/react"
import { AppHeader } from "@/components/app-header"

const navigateMock = vi.fn()
const setProductSearchQueryMock = vi.fn()

vi.mock("@/lib/navigation-context", () => ({
  useNavigation: () => ({
    currentUser: { nome: "Administrador", login: "admin" },
    navigate: navigateMock,
    productSearchQuery: "pastilha",
    setProductSearchQuery: setProductSearchQueryMock,
  }),
}))

describe("AppHeader", () => {
  beforeEach(() => {
    navigateMock.mockReset()
    setProductSearchQueryMock.mockReset()
  })

  it("updates the global product search and opens products on search button submit", () => {
    render(<AppHeader />)

    fireEvent.change(screen.getByRole("textbox", { name: "Buscar produtos" }), {
      target: { value: "filtro" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Buscar produtos" }))

    expect(setProductSearchQueryMock).toHaveBeenCalledWith("filtro")
    expect(navigateMock).toHaveBeenCalledWith("products")
  })

  it("opens products when pressing enter in the header search", () => {
    render(<AppHeader />)

    fireEvent.change(screen.getByRole("textbox", { name: "Buscar produtos" }), {
      target: { value: "filtro" },
    })
    fireEvent.submit(screen.getByRole("search", { name: "Busca de produtos" }))

    expect(setProductSearchQueryMock).toHaveBeenCalledWith("filtro")
    expect(navigateMock).toHaveBeenCalledWith("products")
  })
})
