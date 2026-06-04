"use client"

import { useEffect, useState, type FormEvent } from "react"
import { KeyRound, Save, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useNavigation } from "@/lib/navigation-context"
import {
  fetchCurrentUserProfile,
  updateCurrentUser,
  updateCurrentUserPassword,
} from "@/lib/users-api"

type ProfileForm = {
  nome: string
  login: string
}

export function MyAccountScreen() {
  const { currentUser, refreshCurrentUser } = useNavigation()
  const [profileForm, setProfileForm] = useState<ProfileForm>({
    nome: currentUser?.nome ?? "",
    login: currentUser?.login ?? "",
  })
  const [passwordForm, setPasswordForm] = useState({
    senha: "",
    confirmarSenha: "",
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isSavingPassword, setIsSavingPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadProfile() {
      setIsLoading(true)
      try {
        const user = await fetchCurrentUserProfile()
        if (!active) {
          return
        }

        setProfileForm({
          nome: user.nome,
          login: user.login,
        })
        setError(null)
      } catch (loadError) {
        if (!active) {
          return
        }

        setError(
          loadError instanceof Error
            ? loadError.message
            : "Nao foi possivel carregar sua conta.",
        )
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [])

  function updateProfileField(field: keyof ProfileForm, value: string) {
    setProfileForm((current) => ({ ...current, [field]: value }))
    setSuccessMessage(null)
  }

  function updatePasswordField(field: keyof typeof passwordForm, value: string) {
    setPasswordForm((current) => ({ ...current, [field]: value }))
    setSuccessMessage(null)
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const payload = {
      nome: profileForm.nome.trim(),
      login: profileForm.login.trim(),
    }

    if (!payload.nome || !payload.login) {
      setError("Preencha nome e login.")
      setSuccessMessage(null)
      return
    }

    try {
      setIsSavingProfile(true)
      const updated = await updateCurrentUser(payload)
      setProfileForm({
        nome: updated.nome,
        login: updated.login,
      })
      setError(null)
      setSuccessMessage("Perfil atualizado.")
      await refreshCurrentUser()
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Nao foi possivel atualizar sua conta.",
      )
      setSuccessMessage(null)
    } finally {
      setIsSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (passwordForm.senha.length < 6) {
      setError("Informe uma senha com pelo menos 6 caracteres.")
      setSuccessMessage(null)
      return
    }

    if (passwordForm.senha !== passwordForm.confirmarSenha) {
      setError("As senhas nao conferem.")
      setSuccessMessage(null)
      return
    }

    try {
      setIsSavingPassword(true)
      await updateCurrentUserPassword(passwordForm.senha)
      setPasswordForm({ senha: "", confirmarSenha: "" })
      setError(null)
      setSuccessMessage("Senha atualizada.")
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Nao foi possivel atualizar sua senha.",
      )
      setSuccessMessage(null)
    } finally {
      setIsSavingPassword(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Minha Conta</h2>
        <p className="text-sm text-muted-foreground">
          Dados de acesso da sessao atual
        </p>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Carregando sua conta...</div>
      ) : null}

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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-card-foreground">
              <User className="h-4 w-4 text-chart-2" />
              Perfil
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={handleProfileSubmit}>
              <div className="flex flex-col gap-2">
                <Label htmlFor="my-account-name">Nome</Label>
                <Input
                  id="my-account-name"
                  value={profileForm.nome}
                  onChange={(event) => updateProfileField("nome", event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="my-account-login">Login</Label>
                <Input
                  id="my-account-login"
                  value={profileForm.login}
                  onChange={(event) => updateProfileField("login", event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Perfil</Label>
                <Input disabled value={currentUser?.perfil ?? ""} />
              </div>
              <Button disabled={isSavingProfile || isLoading} type="submit">
                <Save className="h-4 w-4" />
                {isSavingProfile ? "Salvando..." : "Salvar perfil"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-card-foreground">
              <KeyRound className="h-4 w-4 text-chart-2" />
              Senha
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={handlePasswordSubmit}>
              <div className="flex flex-col gap-2">
                <Label htmlFor="my-account-password">Nova senha</Label>
                <Input
                  id="my-account-password"
                  type="password"
                  value={passwordForm.senha}
                  onChange={(event) => updatePasswordField("senha", event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="my-account-password-confirm">Confirmar senha</Label>
                <Input
                  id="my-account-password-confirm"
                  type="password"
                  value={passwordForm.confirmarSenha}
                  onChange={(event) =>
                    updatePasswordField("confirmarSenha", event.target.value)
                  }
                />
              </div>
              <Button disabled={isSavingPassword || isLoading} type="submit">
                <KeyRound className="h-4 w-4" />
                {isSavingPassword ? "Salvando..." : "Atualizar senha"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
