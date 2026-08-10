"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useStore } from "@/components/store-provider"
import { PageHeader } from "@/components/page-header"
import { CurrencyInput } from "@/components/currency-input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PACKAGING_CATEGORY_LABEL, type Packaging, type PackagingCategory } from "@/lib/types"
import { formatIDR } from "@/lib/costing"
import { Plus, Pencil, Trash2, Package } from "lucide-react"

const CATEGORIES = Object.keys(PACKAGING_CATEGORY_LABEL) as PackagingCategory[]

const empty = { name: "", category: "LABEL" as PackagingCategory, price: 0, note: "" }

export default function PackagingPage() {
  const { packagings, addPackaging, updatePackaging, removePackaging } = useStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Packaging | null>(null)
  const [form, setForm] = useState(empty)

  function openNew() {
    setEditing(null)
    setForm(empty)
    setOpen(true)
  }
  function openEdit(p: Packaging) {
    setEditing(p)
    setForm({ name: p.name, category: p.category, price: p.price, note: p.note ?? "" })
    setOpen(true)
  }
  function save() {
    if (!form.name.trim()) {
      toast.error("Nama item wajib diisi")
      return
    }
    if (editing) {
      updatePackaging(editing.id, form)
      toast.success("Packaging diperbarui")
    } else {
      addPackaging(form)
      toast.success("Packaging ditambahkan")
    }
    setOpen(false)
  }

  return (
    <>
      <PageHeader
        title="Master Packaging & Aksesoris"
        description="Label, hangtag, ziplock, box, dan aksesoris lain beserta harga per unit."
        action={
          <Button onClick={openNew}>
            <Plus className="size-4" /> Tambah Packaging
          </Button>
        }
      />

      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Item</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead className="text-right">Harga / unit</TableHead>
              <TableHead className="w-24 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {packagings.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                  <Package className="mx-auto mb-2 size-6 opacity-40" />
                  Belum ada packaging. Klik “Tambah Packaging”.
                </TableCell>
              </TableRow>
            )}
            {packagings.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-normal">
                    {PACKAGING_CATEGORY_LABEL[p.category]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatIDR(p.price)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(p)} aria-label="Edit">
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        removePackaging(p.id)
                        toast.success("Packaging dihapus")
                      }}
                      aria-label="Hapus"
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Packaging" : "Tambah Packaging"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Nama Item</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Hangtag Art Carton"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Kategori</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm({ ...form, category: v as PackagingCategory })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {PACKAGING_CATEGORY_LABEL[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="price">Harga / unit</Label>
                <CurrencyInput
                  id="price"
                  value={form.price}
                  onChange={(v) => setForm({ ...form, price: v })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={save}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
