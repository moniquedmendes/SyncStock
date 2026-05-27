"use client"

import { useEffect, useMemo, useState } from "react"
import { Search, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { UserFormDialog } from "@/components/screens/users/user-form-dialog"
import { UsersTable } from "@/components/screens/users/users-table"
import {
  activateUser,
  deactivateUser,
  fetchUsers,
  type User,
} from "@/lib/users-api"

export function UsersScreen() {
  const [users, setUsers] = useState<User[]>([])
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [reloadVersion, setReloadVersion] = useState(0)
  const [statusActionId, setStatusActionId] = useState<number | null>(null)

  useEffect(() => {
    let active = true

    async function loadUsers() {
      try {
        setIsLoading(true)
        setErrorMessage(null)
        const data = await fetchUsers()
        if (active) {
          setUsers(data)
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Nao foi possivel carregar os usuarios.",
          )
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadUsers()

    return () => {
      active = false
    }
  }, [reloadVersion])

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    if (!normalizedSearch) {
      return users
    }

    return users.filter(
      (user) =>
        user.nome.toLowerCase().includes(normalizedSearch) ||
        user.login.toLowerCase().includes(normalizedSearch),
    )
  }, [search, users])

  function applySavedUser(savedUser: User) {
    setUsers((currentUsers) => {
      const exists = currentUsers.some((user) => user.id === savedUser.id)
      if (!exists) {
        return [savedUser, ...currentUsers]
      }

      return currentUsers.map((user) =>
        user.id === savedUser.id ? savedUser : user,
      )
    })
  }

  function openCreateDialog() {
    setSelectedUser(null)
    setIsFormOpen(true)
  }

  function openEditDialog(user: User) {
    setSelectedUser(user)
    setIsFormOpen(true)
  }

  async function handleStatusChange(user: User, nextActive: boolean) {
    try {
      setStatusActionId(user.id)
      setErrorMessage(null)
      const savedUser = nextActive
        ? await activateUser(user.id)
        : await deactivateUser(user.id)
      applySavedUser(savedUser)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Nao foi possivel atualizar o usuario.",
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
            Gestao de Usuarios
          </h2>
          <p className="text-sm text-muted-foreground">
            Gerencie usuarios, perfis e acesso ao sistema
          </p>
        </div>
        <Button size="sm" onClick={openCreateDialog}>
          <UserPlus className="h-4 w-4" />
          Novo Usuario
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Buscar usuarios"
            className="h-9 border-border bg-secondary pl-9 text-sm"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome ou login..."
            value={search}
          />
        </div>
        <Button
          className="h-9"
          onClick={() => setReloadVersion((current) => current + 1)}
          type="button"
        >
          <Search className="h-4 w-4" />
          Atualizar
        </Button>
      </div>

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
            Carregando usuarios...
          </CardContent>
        </Card>
      ) : null}

      <UsersTable
        users={filteredUsers}
        isLoading={isLoading}
        statusActionId={statusActionId}
        onEdit={openEditDialog}
        onActivate={(user) => void handleStatusChange(user, true)}
        onDeactivate={(user) => void handleStatusChange(user, false)}
      />

      <UserFormDialog
        open={isFormOpen}
        user={selectedUser}
        onClose={() => setIsFormOpen(false)}
        onSaved={applySavedUser}
      />
    </div>
  )
}
