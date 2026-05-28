import { fireEvent, render, screen } from "@testing-library/react"
import { AppSidebar } from "@/components/app-sidebar"

const navigationMock = vi.hoisted(() => ({
  currentPage: "dashboard",
  currentUser: { nome: "Maria", login: "maria", perfil: "Operador" },
  navigate: vi.fn(),
  logout: vi.fn(),
}))

vi.mock("@/lib/navigation-context", () => ({
  useNavigation: () => navigationMock,
}))

describe("AppSidebar", () => {
  beforeEach(() => {
    navigationMock.currentPage = "dashboard"
    navigationMock.currentUser = { nome: "Maria", login: "maria", perfil: "Operador" }
    navigationMock.navigate.mockReset()
    navigationMock.logout.mockReset()
  })

  it("hides admin-only entries for operators and exposes Minha Conta", () => {
    render(<AppSidebar />)

    expect(screen.getByRole("button", { name: "Minha Conta" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Usuarios" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Configuracoes" })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Minha Conta" }))

    expect(navigationMock.navigate).toHaveBeenCalledWith("my-account")
  })

  it("keeps user management and settings visible for admins", () => {
    navigationMock.currentUser = { nome: "Admin", login: "admin", perfil: "Admin" }

    render(<AppSidebar />)

    expect(screen.getByRole("button", { name: "Usuarios" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Configuracoes" })).toBeInTheDocument()
  })
})
