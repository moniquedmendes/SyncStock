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
  updateProduct,
  type Product,
  type UpdateProductInput,
} from "@/lib/products-api"

type ProductFormState = {
  codigo: string
  nome: string
  categoria: string
  marca: string
  fornecedor: string
  preco: string
  quantidadeEstoque: string
  estoqueMinimo: string
}

interface ProductEditDialogProps {
  product: Product | null
  onClose: () => void
  onUpdated: (product: Product) => void
}

function toProductForm(product: Product): ProductFormState {
  return {
    codigo: product.codigo,
    nome: product.nome,
    categoria: product.categoria,
    marca: product.marca,
    fornecedor: product.fornecedor,
    preco: String(product.preco),
    quantidadeEstoque: String(product.quantidadeEstoque),
    estoqueMinimo: String(product.estoqueMinimo),
  }
}

function toUpdateInput(form: ProductFormState): UpdateProductInput {
  return {
    codigo: form.codigo.trim(),
    nome: form.nome.trim(),
    categoria: form.categoria.trim(),
    marca: form.marca.trim(),
    fornecedor: form.fornecedor.trim(),
    preco: Number(form.preco),
    quantidadeEstoque: Number(form.quantidadeEstoque),
    estoqueMinimo: Number(form.estoqueMinimo),
  }
}

function validateProductForm(input: UpdateProductInput): string | null {
  if (
    !input.codigo ||
    !input.nome ||
    !input.categoria ||
    !input.marca ||
    !input.fornecedor
  ) {
    return "Preencha todos os campos antes de salvar o produto."
  }

  if (
    !Number.isFinite(input.preco) ||
    !Number.isInteger(input.quantidadeEstoque) ||
    !Number.isInteger(input.estoqueMinimo) ||
    input.preco < 0 ||
    input.quantidadeEstoque < 0 ||
    input.estoqueMinimo < 0
  ) {
    return "Informe preco e quantidades validos."
  }

  return null
}

export function ProductEditDialog({
  product,
  onClose,
  onUpdated,
}: ProductEditDialogProps) {
  const [form, setForm] = useState<ProductFormState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setForm(product ? toProductForm(product) : null)
    setError(null)
  }, [product])

  function updateForm(field: keyof ProductFormState, value: string) {
    setForm((current) => (current ? { ...current, [field]: value } : current))
  }

  function handleClose() {
    if (!isSaving) {
      onClose()
    }
  }

  async function handleSave() {
    if (!product || !form) {
      return
    }

    const input = toUpdateInput(form)
    const validationError = validateProductForm(input)
    if (validationError) {
      setError(validationError)
      return
    }

    try {
      setIsSaving(true)
      setError(null)
      const updatedProduct = await updateProduct(product.id, input)
      onUpdated(updatedProduct)
      onClose()
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Nao foi possivel atualizar o produto.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-3xl border-border bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle>Editar Produto</DialogTitle>
          <DialogDescription>
            Atualize cadastro, estoque e regras minimas do produto.
          </DialogDescription>
        </DialogHeader>

        {form ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-codigo">Codigo</Label>
              <Input
                id="edit-codigo"
                value={form.codigo}
                onChange={(event) => updateForm("codigo", event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-nome">Nome</Label>
              <Input
                id="edit-nome"
                value={form.nome}
                onChange={(event) => updateForm("nome", event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-categoria">Categoria</Label>
              <Input
                id="edit-categoria"
                value={form.categoria}
                onChange={(event) =>
                  updateForm("categoria", event.target.value)
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-marca">Marca</Label>
              <Input
                id="edit-marca"
                value={form.marca}
                onChange={(event) => updateForm("marca", event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-fornecedor">Fornecedor</Label>
              <Input
                id="edit-fornecedor"
                value={form.fornecedor}
                onChange={(event) =>
                  updateForm("fornecedor", event.target.value)
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-preco">Preco</Label>
              <Input
                id="edit-preco"
                min="0"
                step="0.01"
                type="number"
                value={form.preco}
                onChange={(event) => updateForm("preco", event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-quantidade">Quantidade atual</Label>
              <Input
                id="edit-quantidade"
                min="0"
                step="1"
                type="number"
                value={form.quantidadeEstoque}
                onChange={(event) =>
                  updateForm("quantidadeEstoque", event.target.value)
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-minimo">Estoque minimo</Label>
              <Input
                id="edit-minimo"
                min="0"
                step="1"
                type="number"
                value={form.estoqueMinimo}
                onChange={(event) =>
                  updateForm("estoqueMinimo", event.target.value)
                }
              />
            </div>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        ) : null}

        <DialogFooter>
          <Button
            disabled={isSaving}
            type="button"
            variant="outline"
            onClick={handleClose}
          >
            Cancelar
          </Button>
          <Button disabled={isSaving} type="button" onClick={() => void handleSave()}>
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar alteracoes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
