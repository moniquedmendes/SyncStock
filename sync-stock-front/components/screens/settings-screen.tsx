"use client"

import { useEffect, useMemo, useState } from "react"
import { RefreshCw, RotateCcw, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useNavigation } from "@/lib/navigation-context"
import {
  fetchSettings,
  updateSettings,
  type SettingsData,
} from "@/lib/settings-api"

export function SettingsScreen() {
  const { currentUser } = useNavigation()
  const [savedSettings, setSavedSettings] = useState<SettingsData | null>(null)
  const [form, setForm] = useState<SettingsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const isAdmin = currentUser?.perfil === "Admin"

  const hasChanges = useMemo(
    () => JSON.stringify(savedSettings) !== JSON.stringify(form),
    [form, savedSettings],
  )

  async function loadSettings() {
    setIsLoading(true)
    setSuccessMessage(null)

    try {
      const data = await fetchSettings()
      setSavedSettings(data)
      setForm(data)
      setError(null)
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Nao foi possivel carregar as configuracoes.",
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!isAdmin) {
      setIsLoading(false)
      return
    }

    void loadSettings()
  }, [isAdmin])

  function updateField<K extends keyof SettingsData>(field: K, value: SettingsData[K]) {
    setForm((current) => (current ? { ...current, [field]: value } : current))
    setSuccessMessage(null)
  }

  function discardChanges() {
    setForm(savedSettings)
    setSuccessMessage(null)
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) {
      return
    }

    setIsSaving(true)
    try {
      const updated = await updateSettings(form)
      setSavedSettings(updated)
      setForm(updated)
      setError(null)
      setSuccessMessage("Configuracoes salvas com sucesso.")
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Nao foi possivel salvar as configuracoes.",
      )
      setSuccessMessage(null)
    } finally {
      setIsSaving(false)
    }
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div
          role="alert"
          className="rounded border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive-foreground"
        >
          Acesso restrito a administradores.
        </div>
      </div>
    )
  }

  if (isLoading && !form) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="text-sm text-muted-foreground">
          Carregando configuracoes...
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Configuracoes</h2>
          <p className="text-sm text-muted-foreground">
            Configuracoes gerais do sistema
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadSettings()}>
          <RefreshCw className="h-4 w-4" />
          Recarregar
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive-foreground"
        >
          {error}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300"
        >
          {successMessage}
        </div>
      ) : null}

      <form className="grid grid-cols-1 gap-6 xl:grid-cols-2" onSubmit={handleSubmit}>
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-card-foreground">
              Dados da Empresa
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-company-name">Nome da Empresa</Label>
              <Input
                id="settings-company-name"
                value={form?.nomeEmpresa ?? ""}
                onChange={(event) => updateField("nomeEmpresa", event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-company-cnpj">CNPJ</Label>
              <Input
                id="settings-company-cnpj"
                value={form?.cnpj ?? ""}
                onChange={(event) => updateField("cnpj", event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-company-address">Endereco</Label>
              <Input
                id="settings-company-address"
                value={form?.endereco ?? ""}
                onChange={(event) => updateField("endereco", event.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button disabled={isSaving || !form || !hasChanges} type="submit">
                <Save className="h-4 w-4" />
                {isSaving ? "Salvando..." : "Salvar Alteracoes"}
              </Button>
              <Button
                disabled={isSaving || !hasChanges}
                onClick={discardChanges}
                type="button"
                variant="outline"
              >
                <RotateCcw className="h-4 w-4" />
                Descartar Alteracoes
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-card-foreground">
              Preferencias do Sistema
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <SettingSwitch
              checked={form?.notificacoesEstoqueBaixo ?? false}
              description="Receber alertas quando produtos atingirem estoque minimo"
              label="Notificacoes de estoque baixo"
              onChange={(checked) => updateField("notificacoesEstoqueBaixo", checked)}
            />
            <SettingSwitch
              checked={form?.relatoriosAutomaticos ?? false}
              description="Gerar relatorios semanais automaticamente"
              label="Relatorios automaticos"
              onChange={(checked) => updateField("relatoriosAutomaticos", checked)}
            />
            <SettingSwitch
              checked={form?.backupAutomatico ?? false}
              description="Realizar backup diario dos dados do sistema"
              label="Backup automatico"
              onChange={(checked) => updateField("backupAutomatico", checked)}
            />
            <SettingSwitch
              checked={form?.modoAuditoria ?? false}
              description="Registrar todas as acoes dos usuarios no log"
              label="Modo de auditoria"
              onChange={(checked) => updateField("modoAuditoria", checked)}
            />
          </CardContent>
        </Card>
      </form>
    </div>
  )
}

function SettingSwitch({
  checked,
  description,
  label,
  onChange,
}: {
  checked: boolean
  description: string
  label: string
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border pb-5 last:border-b-0 last:pb-0">
      <div>
        <p className="text-sm text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
