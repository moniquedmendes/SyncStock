"use client"

import { useEffect, useMemo, useState } from "react"
import { Plus, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ProductEditDialog } from "@/components/screens/products/product-edit-dialog"
import { ProductsTable } from "@/components/screens/products/products-table"
import { useNavigation } from "@/lib/navigation-context"
import { deactivateProduct, fetchProducts, reactivateProduct, type Product, type ProductStatusFilter } from "@/lib/products-api"

const statusOptions: Array<{ label: string; value: ProductStatusFilter }> = [
  { label: "Ativos", value: "active" },
  { label: "Inativos", value: "inactive" },
  { label: "Todos", value: "all" },
]

export function ProductsScreen() {
  const { navigate, productSearchQuery, setProductSearchQuery } = useNavigation()
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [supplierFilter, setSupplierFilter] = useState("all")
  const [statusFilter, setStatusFilter] =
    useState<ProductStatusFilter>("active")
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [statusActionId, setStatusActionId] = useState<number | null>(null)

  useEffect(() => {
    let active = true

    async function loadProducts() {
      try {
        setIsLoading(true)
        setErrorMessage(null)
        const data = await fetchProducts({ status: statusFilter })
        if (active) {
          setProducts(data)
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Nao foi possivel carregar os produtos.",
          )
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadProducts()

    return () => {
      active = false
    }
  }, [reloadVersion, statusFilter])

  const categoryOptions = useMemo(
    () => Array.from(new Set(products.map((product) => product.categoria))),
    [products],
  )
  const supplierOptions = useMemo(
    () => Array.from(new Set(products.map((product) => product.fornecedor))),
    [products],
  )
  const filtered = useMemo(
    () =>
      products.filter((product) => {
        const normalizedSearch = productSearchQuery.trim().toLowerCase()
        const matchSearch =
          !normalizedSearch ||
          product.nome.toLowerCase().includes(normalizedSearch) ||
          product.codigo.toLowerCase().includes(normalizedSearch) ||
          product.marca.toLowerCase().includes(normalizedSearch) ||
          product.fornecedor.toLowerCase().includes(normalizedSearch)
        const matchCategory =
          categoryFilter === "all" || product.categoria === categoryFilter
        const matchSupplier =
          supplierFilter === "all" || product.fornecedor === supplierFilter

        return matchSearch && matchCategory && matchSupplier
      }),
    [products, productSearchQuery, categoryFilter, supplierFilter],
  )

  function productMatchesStatus(product: Product) {
    return (
      statusFilter === "all" ||
      (statusFilter === "active" && product.ativo) ||
      (statusFilter === "inactive" && !product.ativo)
    )
  }

  function applyUpdatedProduct(updatedProduct: Product) {
    setProducts((currentProducts) =>
      currentProducts.flatMap((product) => {
        if (product.id !== updatedProduct.id) {
          return [product]
        }

        return productMatchesStatus(updatedProduct) ? [updatedProduct] : []
      }),
    )
  }

  async function handleDeactivate(product: Product) {
    try {
      setStatusActionId(product.id)
      setErrorMessage(null)
      applyUpdatedProduct(await deactivateProduct(product.id))
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Nao foi possivel inativar o produto.",
      )
    } finally {
      setStatusActionId(null)
    }
  }

  async function handleReactivate(product: Product) {
    try {
      setStatusActionId(product.id)
      setErrorMessage(null)
      applyUpdatedProduct(await reactivateProduct(product.id))
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Nao foi possivel reativar o produto.",
      )
    } finally {
      setStatusActionId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            Consulta de Produtos
          </h2>
          <p className="text-sm text-muted-foreground">
            Pesquise, edite e gerencie o status do catalogo de pecas
          </p>
        </div>
        <Button size="sm" onClick={() => navigate("product-register")}>
          <Plus className="h-4 w-4" />
          Novo Produto
        </Button>
      </div>

      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-card-foreground">
            Filtros de Pesquisa
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex min-w-64 flex-1 flex-col gap-2">
              <Label className="text-xs text-muted-foreground" htmlFor="product-search">
                Produto
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="product-search"
                  placeholder="Buscar por nome, codigo, marca ou fornecedor..."
                  value={productSearchQuery}
                  onChange={(event) => setProductSearchQuery(event.target.value)}
                  className="h-9 border-border bg-secondary pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
                />
              </div>
            </div>
            <div className="flex w-48 flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Categoria</Label>
              <Select
                value={categoryFilter}
                onValueChange={setCategoryFilter}
              >
                <SelectTrigger className="h-9 border-border bg-secondary text-foreground">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent className="border-border bg-card">
                  <SelectItem value="all">Todas</SelectItem>
                  {categoryOptions.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex w-56 flex-col gap-2">
              <Label className="text-xs text-muted-foreground">Fornecedor</Label>
              <Select
                value={supplierFilter}
                onValueChange={setSupplierFilter}
              >
                <SelectTrigger className="h-9 border-border bg-secondary text-foreground">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent className="border-border bg-card">
                  <SelectItem value="all">Todos</SelectItem>
                  {supplierOptions.map((supplier) => (
                    <SelectItem key={supplier} value={supplier}>
                      {supplier}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-xs text-muted-foreground">
                Situacao
              </Label>
              <div
                aria-label="Status dos produtos"
                className="flex rounded-md border border-border bg-secondary p-0.5"
                role="group"
              >
                {statusOptions.map((option) => (
                  <Button
                    key={option.value}
                    aria-pressed={statusFilter === option.value}
                    className="h-8 rounded px-3"
                    onClick={() => setStatusFilter(option.value)}
                    size="sm"
                    type="button"
                    variant={statusFilter === option.value ? "default" : "ghost"}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
            <Button
              size="sm"
              type="button"
              className="h-9"
              onClick={() => setReloadVersion((current) => current + 1)}
            >
              <Search className="h-4 w-4" />
              Atualizar
            </Button>
          </div>
        </CardContent>
      </Card>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <Card className="border-border bg-card">
          <CardContent className="px-6 py-10 text-sm text-muted-foreground">
            Carregando produtos...
          </CardContent>
        </Card>
      ) : null}

      <ProductsTable
        products={filtered}
        isLoading={isLoading}
        statusActionId={statusActionId}
        onEdit={setSelectedProduct}
        onDeactivate={(product) => void handleDeactivate(product)}
        onReactivate={(product) => void handleReactivate(product)}
      />

      <ProductEditDialog
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onUpdated={applyUpdatedProduct}
      />
    </div>
  )
}
