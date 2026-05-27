"use client"

import { useEffect, useState } from "react"
import { Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createUser,
  updateUser,
  updateUserPassword,
  type User,
  type UserProfile,
} from "@/lib/users-api"

type UserFormState = {
  nome: string
  login: string
  senha: string
  perfil: UserProfile
}

interface UserFormDialogProps {
  user: User | null
  open: boolean
  onClose: () => void
  onSaved: (user: User) => void
}

const emptyForm: UserFormState = {
  nome: "",
  login: "",
  senha: "",
  perfil: "Operador",
}

function toForm(user: User | null): UserFormState {
  if (!user) {
    return emptyForm
  }

  return {
    nome: user.nome,
    login: user.login,
    senha: "",
    perfil: user.perfil,
  }
}

function validate(form: UserFormState, isEditing: boolean): string | null {
  if (!form.nome.trim() || !form.login.trim() || !form.perfil) {
    return "Preencha nome, login e perfil."
  }

  if (!isEditing && form.senha.length < 6) {
    return "Informe uma senha com pelo menos 6 caracteres."
  }

  if (isEditing && form.senha && form.senha.length < 6) {
    return "A nova senha precisa ter pelo menos 6 caracteres."
  }

  return null
}

export function UserFormDialog({
  user,
  open,
  onClose,
  onSaved,
}: UserFormDialogProps) {
  const [form, setForm] = useState<UserFormState>(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const isEditing = user !== null

  useEffect(() => {
    if (open) {
      setForm(toForm(user))
      setError(null)
    }
  }, [open, user])

  function updateField(field: keyof UserFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleClose() {
    if (!isSaving) {
      onClose()
    }
  }

  async function handleSave() {
    const validationError = validate(form, isEditing)
    if (validationError) {
      setError(validationError)
      return
    }

    try {
      setIsSaving(true)
      setError(null)
      const payload = {
        nome: form.nome.trim(),
        login: form.login.trim(),
        perfil: form.perfil,
      }
      const savedUser = isEditing
        ? await updateUser(user!.id, payload)
        : await createUser({ ...payload, senha: form.senha })

      if (isEditing && form.senha) {
        onSaved(await updateUserPassword(savedUser.id, form.senha))
      } else {
        onSaved(savedUser)
      }

      onClose()
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Nao foi possivel salvar o usuario.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && handleClose()}>
      <DialogContent className="border-border bg-card text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Usuario" : "Cadastrar Usuario"}</DialogTitle>
          <DialogDescription>
            Defina acesso, perfil e senha de operacao.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="user-name">Nome</Label>
            <Input
              id="user-name"
              value={form.nome}
              onChange={(event) => updateField("nome", event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="user-login">Login</Label>
            <Input
              id="user-login"
              value={form.login}
              onChange={(event) => updateField("login", event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="user-password">
              {isEditing ? "Nova senha" : "Senha"}
            </Label>
            <Input
              id="user-password"
              placeholder={isEditing ? "Opcional" : "Minimo 6 caracteres"}
              type="password"
              value={form.senha}
              onChange={(event) => updateField("senha", event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Perfil</Label>
            <div className="flex rounded-md border border-border bg-secondary p-0.5">
              {(["Admin", "Operador"] as UserProfile[]).map((profile) => (
                <Button
                  key={profile}
                  aria-pressed={form.perfil === profile}
                  className="h-8 flex-1 rounded"
                  onClick={() => updateField("perfil", profile)}
                  type="button"
                  variant={form.perfil === profile ? "default" : "ghost"}
                >
                  {profile === "Admin" ? "Administrador" : "Operador"}
                </Button>
              ))}
            </div>
          </div>
        </div>
        {error ? (
          <div
            role="alert"
            className="rounded border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        ) : null}
        <DialogFooter>
          <Button disabled={isSaving} onClick={handleClose} type="button" variant="outline">
            Cancelar
          </Button>
          <Button disabled={isSaving} onClick={() => void handleSave()} type="button">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Usuario"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
