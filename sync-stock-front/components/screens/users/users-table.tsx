"use client"

import { Pencil, Power, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { User } from "@/lib/users-api"

interface UsersTableProps {
  users: User[]
  isLoading: boolean
  statusActionId: number | null
  onEdit: (user: User) => void
  onActivate: (user: User) => void
  onDeactivate: (user: User) => void
}

function formatProfile(profile: string) {
  return profile === "Admin" ? "Administrador" : profile
}

export function UsersTable({
  users,
  isLoading,
  statusActionId,
  onEdit,
  onActivate,
  onDeactivate,
}: UsersTableProps) {
  return (
    <Card className="border-border bg-card" aria-busy={isLoading}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-card-foreground">
          Usuarios do Sistema
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-xs text-muted-foreground">Nome</TableHead>
              <TableHead className="text-xs text-muted-foreground">Login</TableHead>
              <TableHead className="text-xs text-muted-foreground">Perfil</TableHead>
              <TableHead className="text-xs text-muted-foreground">Status</TableHead>
              <TableHead className="text-right text-xs text-muted-foreground">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!isLoading && users.length === 0 ? (
              <TableRow className="border-border">
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  Nenhum usuario encontrado.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user, index) => (
                <TableRow
                  key={user.id}
                  className={`border-border ${index % 2 === 0 ? "bg-card" : "bg-secondary/20"}`}
                >
                  <TableCell className="text-sm font-medium text-card-foreground">
                    {user.nome}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {user.login}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={
                        user.perfil === "Admin"
                          ? "border-none bg-primary/20 text-chart-2"
                          : "border-none bg-secondary text-muted-foreground"
                      }
                    >
                      {formatProfile(user.perfil)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={
                        user.ativo
                          ? "border-none bg-emerald-500/15 text-emerald-300"
                          : "border-none bg-secondary text-muted-foreground"
                      }
                    >
                      {user.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        aria-label={`Editar ${user.login}`}
                        onClick={() => onEdit(user)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        <Pencil className="h-4 w-4" />
                        Editar
                      </Button>
                      {user.ativo ? (
                        <Button
                          aria-label={`Inativar ${user.login}`}
                          disabled={statusActionId === user.id}
                          onClick={() => onDeactivate(user)}
                          size="sm"
                          type="button"
                          variant="destructive"
                        >
                          <Power className="h-4 w-4" />
                          Inativar
                        </Button>
                      ) : (
                        <Button
                          aria-label={`Ativar ${user.login}`}
                          disabled={statusActionId === user.id}
                          onClick={() => onActivate(user)}
                          size="sm"
                          type="button"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Ativar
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
