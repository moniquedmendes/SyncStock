"use client"

import { useMemo, useState } from "react"
import { Download, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ReportsMovementsTable } from "@/components/screens/reports/reports-movements-table"
import { ReportsSummaryCards } from "@/components/screens/reports/reports-summary-cards"
import {
  downloadReportCsv,
  fetchReportMovements,
  fetchReportSummary,
  type ReportFilters,
  type ReportMovement,
  type ReportSummary,
} from "@/lib/reports-api"

export function ReportsScreen() {
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [summary, setSummary] = useState<ReportSummary | null>(null)
  const [movements, setMovements] = useState<ReportMovement[]>([])
  const [wasGenerated, setWasGenerated] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const filters = useMemo<ReportFilters>(
    () => ({
      from: startDate || undefined,
      to: endDate || undefined,
    }),
    [endDate, startDate],
  )

  function validatePeriod() {
    if (startDate && endDate && startDate > endDate) {
      setError("Periodo invalido: data inicial maior que data final.")
      setStatus(null)
      return false
    }

    return true
  }

  async function handleGenerateReport() {
    if (!validatePeriod()) {
      return
    }

    setIsLoading(true)
    setError(null)
    setStatus(null)

    try {
      const [summaryData, movementData] = await Promise.all([
        fetchReportSummary(filters),
        fetchReportMovements(filters),
      ])
      setSummary(summaryData)
      setMovements(movementData)
      setWasGenerated(true)
    } catch (reportError) {
      setError(
        reportError instanceof Error
          ? reportError.message
          : "Nao foi possivel gerar o relatorio.",
      )
    } finally {
      setIsLoading(false)
    }
  }

  async function handleExportCsv() {
    if (!validatePeriod()) {
      return
    }

    setIsExporting(true)
    setError(null)
    setStatus(null)

    try {
      const blob = await downloadReportCsv(filters)
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "syncstock-relatorio.csv"
      link.click()
      URL.revokeObjectURL(url)
      setStatus("CSV exportado com sucesso.")
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "Nao foi possivel exportar o CSV.",
      )
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Relatorios</h2>
          <p className="text-sm text-muted-foreground">
            Visualize e exporte relatorios reais do sistema
          </p>
        </div>
        <Button
          disabled={isExporting}
          onClick={() => void handleExportCsv()}
          type="button"
          variant="outline"
        >
          <Download className="h-4 w-4" />
          {isExporting ? "Exportando..." : "Exportar CSV"}
        </Button>
      </div>

      <Card className="border-border bg-card">
        <CardContent className="flex flex-wrap items-end gap-4 p-4">
          <div className="flex flex-col gap-2">
            <Label className="text-xs text-muted-foreground" htmlFor="report-start">
              Data Inicial
            </Label>
            <Input
              className="h-9 w-44 border-border bg-secondary text-foreground [color-scheme:dark]"
              id="report-start"
              onChange={(event) => setStartDate(event.target.value)}
              type="date"
              value={startDate}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-xs text-muted-foreground" htmlFor="report-end">
              Data Final
            </Label>
            <Input
              className="h-9 w-44 border-border bg-secondary text-foreground [color-scheme:dark]"
              id="report-end"
              onChange={(event) => setEndDate(event.target.value)}
              type="date"
              value={endDate}
            />
          </div>
          <Button
            className="h-9"
            disabled={isLoading}
            onClick={() => void handleGenerateReport()}
            type="button"
          >
            <RefreshCw className="h-4 w-4" />
            {isLoading ? "Gerando..." : "Gerar Relatorio"}
          </Button>
        </CardContent>
      </Card>

      {error ? (
        <div
          className="rounded border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive-foreground"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {status ? (
        <div
          className="rounded border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300"
          role="status"
        >
          {status}
        </div>
      ) : null}

      <ReportsSummaryCards summary={summary} />
      <ReportsMovementsTable movements={movements} wasGenerated={wasGenerated} />
    </div>
  )
}
