"use client"

import type { FormEvent } from "react"
import { Bell, Search, User } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useNavigation } from "@/lib/navigation-context"

export function AppHeader() {
  const { currentUser, navigate, productSearchQuery, setProductSearchQuery } =
    useNavigation()

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate("products")
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-accent px-6">
      <form
        role="search"
        aria-label="Busca de produtos"
        className="flex w-96 max-w-[40vw] items-center gap-2"
        onSubmit={handleSearch}
      >
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Buscar produtos"
            placeholder="Buscar produtos, fornecedores..."
            value={productSearchQuery}
            onChange={(event) => setProductSearchQuery(event.target.value)}
            className="h-9 border-secondary bg-secondary pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
          />
        </div>
        <button
          type="submit"
          aria-label="Buscar produtos"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-secondary bg-secondary text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Search className="h-4 w-4" />
        </button>
      </form>

      {/* Right actions */}
      <div className="flex items-center gap-4">
        <button className="relative rounded p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-chart-2" />
          <span className="sr-only">Notificacoes</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
            <User className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-foreground">
              {currentUser?.nome ?? "Usuario"}
            </p>
            <p className="text-xs text-muted-foreground">
              {currentUser?.login ?? "Sem sessao ativa"}
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}
