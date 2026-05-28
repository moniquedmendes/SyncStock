import { ArrowDownLeft, ArrowUpRight, Package, TrendingUp } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import type { ReportSummary } from "@/lib/reports-api"

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

export function ReportsSummaryCards({ summary }: { summary: ReportSummary | null }) {
  const cards = [
    {
      label: "Itens em Estoque",
      value: String(summary?.totalStockItems ?? 0),
      icon: Package,
    },
    {
      label: "Valor Total",
      value: currencyFormatter.format(summary?.totalStockValue ?? 0),
      icon: TrendingUp,
    },
    {
      label: "Entradas",
      value: String(summary?.entryQuantity ?? 0),
      icon: ArrowUpRight,
    },
    {
      label: "Saidas",
      value: String(summary?.exitQuantity ?? 0),
      icon: ArrowDownLeft,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className="border-border bg-card">
          <CardContent className="flex items-center justify-between gap-4 p-4">
            <div className="flex flex-col gap-1">
              <p className="text-xs text-muted-foreground">{card.label}</p>
              <p className="text-xl font-bold text-card-foreground">{card.value}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded bg-primary/10">
              <card.icon className="h-5 w-5 text-chart-2" />
            </div>
          </CardContent>
        </Card>
      ))}

      <Card className="border-border bg-card md:col-span-2 xl:col-span-4">
        <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
          <Metric label="Total de Movimentacoes" value={summary?.totalMovements ?? 0} />
          <Metric label="Estoque Baixo" value={summary?.lowStockProducts ?? 0} />
          <Metric
            label="Media de Movimentacoes/Dia"
            value={summary?.averageMovementsPerDay ?? 0}
          />
        </CardContent>
      </Card>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold text-card-foreground">{value}</p>
    </div>
  )
}
