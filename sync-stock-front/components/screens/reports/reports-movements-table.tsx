import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ReportMovement } from "@/lib/reports-api"

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
})

export function ReportsMovementsTable({
  movements,
  wasGenerated,
}: {
  movements: ReportMovement[]
  wasGenerated: boolean
}) {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-card-foreground">
          Movimentacoes do Periodo
        </CardTitle>
      </CardHeader>
      <CardContent>
        {movements.length === 0 ? (
          <div className="rounded border border-border bg-secondary/30 p-6 text-sm text-muted-foreground">
            {wasGenerated
              ? "Nenhuma movimentacao no periodo."
              : "Gere um relatorio para visualizar as movimentacoes."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Data</th>
                  <th className="px-3 py-2 font-medium">Produto</th>
                  <th className="px-3 py-2 font-medium">Tipo</th>
                  <th className="px-3 py-2 text-right font-medium">Quantidade</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id} className="border-b border-border/70">
                    <td className="px-3 py-3 text-muted-foreground">
                      {dateFormatter.format(new Date(movement.date))}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">
                          {movement.productName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {movement.productCode}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-foreground">{movement.type}</td>
                    <td className="px-3 py-3 text-right text-foreground">
                      {movement.quantity}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={
                          movement.productActive
                            ? "text-xs text-emerald-300"
                            : "text-xs text-amber-300"
                        }
                      >
                        {movement.productActive ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
