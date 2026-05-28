"use client"

import { useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  fetchStockMovements,
  type StockMovementListItem,
  type StockMovementType,
} from "@/lib/stock-movements-api"

type MovementTypeFilter = StockMovementType | "all"

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR").format(new Date(value))
}

export function StockHistoryScreen() {
  const [movements, setMovements] = useState<StockMovementListItem[]>([])
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [movementType, setMovementType] = useState<MovementTypeFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadVersion, setReloadVersion] = useState(0)

  useEffect(() => {
    let active = true

    async function loadMovements() {
      if (startDate && endDate && startDate > endDate) {
        setErrorMessage("Data inicial deve ser menor ou igual a data final.")
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setErrorMessage(null)
        const data = await fetchStockMovements({
          from: startDate,
          to: endDate,
          type: movementType,
        })

        if (active) {
          setMovements(data)
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Nao foi possivel carregar as movimentacoes.",
          )
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadMovements()

    return () => {
      active = false
    }
  }, [reloadVersion, startDate, endDate, movementType])

  const filteredMovements = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase()
    if (!normalizedSearch) {
      return movements
    }

    return movements.filter((movement) =>
      [
        movement.productName,
        movement.type,
        movement.observation,
        String(movement.productId),
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch),
    )
  }, [movements, searchQuery])

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">
          Historico de Movimentacoes
        </h2>
        <p className="text-sm text-muted-foreground">
          Consulte entradas e saidas registradas pela API
        </p>
      </div>

      <Card className="border-border bg-card">
        <CardContent className="flex flex-wrap items-end gap-4 p-4">
          <div className="flex min-w-72 flex-1 flex-col gap-2">
            <Label htmlFor="history-search" className="text-xs text-muted-foreground">
              Busca
            </Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="history-search"
                placeholder="Produto ou observacao..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="h-9 border-border bg-secondary pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
              />
            </div>
          </div>
          <div className="flex w-44 flex-col gap-2">
            <Label htmlFor="history-start-date" className="text-xs text-muted-foreground">
              Data Inicial
            </Label>
            <Input
              id="history-start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="h-9 border-border bg-secondary text-foreground focus-visible:ring-primary [color-scheme:dark]"
            />
          </div>
          <div className="flex w-44 flex-col gap-2">
            <Label htmlFor="history-end-date" className="text-xs text-muted-foreground">
              Data Final
            </Label>
            <Input
              id="history-end-date"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="h-9 border-border bg-secondary text-foreground focus-visible:ring-primary [color-scheme:dark]"
            />
          </div>
          <div className="flex w-44 flex-col gap-2">
            <Label className="text-xs text-muted-foreground">Tipo</Label>
            <Select
              value={movementType}
              onValueChange={(value) =>
                setMovementType(value as MovementTypeFilter)
              }
            >
              <SelectTrigger className="h-9 border-border bg-secondary text-foreground">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent className="border-border bg-card">
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="Entrada">Entrada</SelectItem>
                <SelectItem value="Saida">Saida</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            size="sm"
            className="h-9 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => setReloadVersion((current) => current + 1)}
          >
            <Search className="h-4 w-4" />
            Consultar
          </Button>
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

      <Card className="border-border bg-card" aria-busy={isLoading}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-card-foreground">
            Movimentacoes registradas
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs text-muted-foreground">Data</TableHead>
                <TableHead className="text-xs text-muted-foreground">Produto</TableHead>
                <TableHead className="text-xs text-muted-foreground">Tipo</TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">
                  Quantidade
                </TableHead>
                <TableHead className="text-xs text-muted-foreground">
                  Observacao
                </TableHead>
                <TableHead className="text-right text-xs text-muted-foreground">
                  Estoque Atual
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="border-border">
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    Carregando movimentacoes...
                  </TableCell>
                </TableRow>
              ) : filteredMovements.length === 0 ? (
                <TableRow className="border-border">
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    Nenhuma movimentacao encontrada.
                  </TableCell>
                </TableRow>
              ) : (
                filteredMovements.map((movement) => (
                  <TableRow key={movement.id} className="border-border">
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(movement.date)}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-card-foreground">
                      {movement.productName}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={
                          movement.type === "Entrada"
                            ? "border-none bg-primary/20 text-chart-2"
                            : "border-none bg-destructive/20 text-destructive-foreground"
                        }
                      >
                        {movement.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm text-card-foreground">
                      {movement.quantity}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {movement.observation || "-"}
                    </TableCell>
                    <TableCell className="text-right text-sm text-card-foreground">
                      {movement.currentStock}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
