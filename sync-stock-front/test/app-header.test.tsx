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

  it("updates the global product search and opens products on submit", () => {
    render(<AppHeader />)

    fireEvent.change(screen.getByLabelText("Buscar produtos"), {
      target: { value: "filtro" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }))

    expect(setProductSearchQueryMock).toHaveBeenCalledWith("filtro")
    expect(navigateMock).toHaveBeenCalledWith("products")
  })
})
