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
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MATERIAL_UNIT_LABEL, type Material, type MaterialUnit } from "@/lib/types"
import { formatIDR } from "@/lib/costing"
import { Plus, Pencil, Trash2, Ruler } from "lucide-react"

const UNITS = Object.keys(MATERIAL_UNIT_LABEL) as MaterialUnit[]

const empty = { name: "", unit: "METER" as MaterialUnit, latestPrice: 0, supplier: "", note: "" }

export default function BahanPage() {
  const { materials, addMaterial, updateMaterial, removeMaterial } = useStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Material | null>(null)
  const [form, setForm] = useState(empty)

  function openNew() {
    setEditing(null)
    setForm(empty)
    setOpen(true)
  }
  function openEdit(m: Material) {
    setEditing(m)
    setForm({ name: m.name, unit: m.unit, latestPrice: m.latestPrice, supplier: m.supplier ?? "", note: m.note ?? "" })
    setOpen(true)
  }
  function save() {
    if (!form.name.trim()) {
      toast.error("Nama bahan wajib diisi")
      return
    }
    if (editing) {
      updateMaterial(editing.id, form)
      toast.success("Bahan baku diperbarui")
    } else {
      addMaterial(form)
      toast.success("Bahan baku ditambahkan")
    }
    setOpen(false)
  }

  return (
    <>
      <PageHeader
        title="Master Bahan Baku"
        description="Kelola kain, benang, dan aksesoris beserta satuan dan harga beli terbaru."
        action={
          <Button onClick={openNew}>
            <Plus className="size-4" /> Tambah Bahan
          </Button>
        }
      />

      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Bahan</TableHead>
              <TableHead>Satuan</TableHead>
              <TableHead className="text-right">Harga Beli</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Terakhir Diperbarui</TableHead>
              <TableHead className="w-24 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {materials.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  <Ruler className="mx-auto mb-2 size-6 opacity-40" />
                  Belum ada bahan baku. Klik “Tambah Bahan”.
                </TableCell>
              </TableRow>
            )}
            {materials.map((m) => {
              const isRecent = m.updatedAt 
                ? (Date.now() - new Date(m.updatedAt).getTime()) < 7 * 24 * 60 * 60 * 1000 
                : false

              const dateLabel = m.updatedAt 
                ? new Date(m.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) 
                : '—'

              return (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-normal">
                      {MATERIAL_UNIT_LABEL[m.unit]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatIDR(m.latestPrice)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{m.supplier || "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <span className="text-xs text-muted-foreground">{dateLabel}</span>
                      {isRecent && (
                        <Badge variant="outline" className="text-[0.6rem] border-emerald-500/30 text-emerald-600 bg-emerald-500/10">
                          Baru Diperbarui
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(m)} aria-label="Edit">
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          removeMaterial(m.id)
                          toast.success("Bahan baku dihapus")
                        }}
                        aria-label="Hapus"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Bahan Baku" : "Tambah Bahan Baku"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Nama Bahan</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Kain Cotton Combed 24s"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Satuan</Label>
                <Select
                  value={form.unit}
                  onValueChange={(v) => setForm({ ...form, unit: v as MaterialUnit })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {MATERIAL_UNIT_LABEL[u]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="price">Harga Beli / satuan</Label>
                <CurrencyInput
                  id="price"
                  value={form.latestPrice}
                  onChange={(v) => setForm({ ...form, latestPrice: v })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="supplier">Supplier (opsional)</Label>
              <Input
                id="supplier"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                placeholder="Nama toko / supplier"
              />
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
