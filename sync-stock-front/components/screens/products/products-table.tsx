"use client"

import { Pencil, Power, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Product } from "@/lib/products-api"

interface ProductsTableProps {
  products: Product[]
  isLoading: boolean
  statusActionId: number | null
  onEdit: (product: Product) => void
  onDeactivate: (product: Product) => void
  onReactivate: (product: Product) => void
}

export function ProductsTable({
  products,
  isLoading,
  statusActionId,
  onEdit,
  onDeactivate,
  onReactivate,
}: ProductsTableProps) {
  return (
    <Card className="border-border bg-card" aria-busy={isLoading}>
      <CardContent className="overflow-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-xs text-muted-foreground">
                Codigo
              </TableHead>
              <TableHead className="text-xs text-muted-foreground">
                Nome da Peca
              </TableHead>
              <TableHead className="text-xs text-muted-foreground">
                Categoria
              </TableHead>
              <TableHead className="text-xs text-muted-foreground">
                Fornecedor
              </TableHead>
              <TableHead className="text-right text-xs text-muted-foreground">
                Qtd. Atual
              </TableHead>
              <TableHead className="text-right text-xs text-muted-foreground">
                Estoque Min.
              </TableHead>
              <TableHead className="text-xs text-muted-foreground">
                Estoque
              </TableHead>
              <TableHead className="text-xs text-muted-foreground">
                Situacao
              </TableHead>
              <TableHead className="text-right text-xs text-muted-foreground">
                Acoes
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!isLoading && products.length === 0 ? (
              <TableRow className="border-border">
                <TableCell
                  colSpan={9}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  Nenhum produto encontrado com os filtros atuais.
                </TableCell>
              </TableRow>
            ) : (
              products.map((product, index) => (
                <TableRow
                  key={product.id}
                  className={`border-border transition-colors hover:bg-secondary/50 ${index % 2 === 0 ? "bg-card" : "bg-secondary/20"}`}
                >
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {product.codigo}
                  </TableCell>
                  <TableCell className="text-sm font-medium text-card-foreground">
                    {product.nome}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {product.categoria}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {product.fornecedor}
                  </TableCell>
                  <TableCell className="text-right text-sm text-card-foreground">
                    {product.quantidadeEstoque}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {product.estoqueMinimo}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={
                        product.statusEstoque === "Normal"
                          ? "border-none bg-secondary text-muted-foreground"
                          : "border-none bg-destructive/20 text-destructive-foreground"
                      }
                    >
                      {product.statusEstoque}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={
                        product.ativo
                          ? "border-none bg-emerald-500/15 text-emerald-300"
                          : "border-none bg-secondary text-muted-foreground"
                      }
                    >
                      {product.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        aria-label={`Editar ${product.codigo}`}
                        size="sm"
                        type="button"
                        variant="outline"
                        onClick={() => onEdit(product)}
                      >
                        <Pencil className="h-4 w-4" />
                        Editar
                      </Button>
                      {product.ativo ? (
                        <Button
                          aria-label={`Inativar ${product.codigo}`}
                          disabled={statusActionId === product.id}
                          size="sm"
                          type="button"
                          variant="destructive"
                          onClick={() => onDeactivate(product)}
                        >
                          <Power className="h-4 w-4" />
                          Inativar
                        </Button>
                      ) : (
                        <Button
                          aria-label={`Reativar ${product.codigo}`}
                          disabled={statusActionId === product.id}
                          size="sm"
                          type="button"
                          onClick={() => onReactivate(product)}
                        >
                          <RotateCcw className="h-4 w-4" />
                          Reativar
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
