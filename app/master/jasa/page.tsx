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
import { SERVICE_TYPE_LABEL, type Service, type ServiceType } from "@/lib/types"
import { formatIDR } from "@/lib/costing"
import { Plus, Pencil, Trash2, Scissors } from "lucide-react"

const TYPES = Object.keys(SERVICE_TYPE_LABEL) as ServiceType[]

const empty = { name: "", type: "CMT" as ServiceType, vendorName: "", costPerPcs: 0, note: "" }

export default function JasaPage() {
  const { services, addService, updateService, removeService } = useStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState(empty)

  function openNew() {
    setEditing(null)
    setForm(empty)
    setOpen(true)
  }
  function openEdit(s: Service) {
    setEditing(s)
    setForm({ name: s.name, type: s.type, vendorName: s.vendorName ?? "", costPerPcs: s.costPerPcs, note: s.note ?? "" })
    setOpen(true)
  }
  function save() {
    if (!form.name.trim()) {
      toast.error("Nama jasa wajib diisi")
      return
    }
    if (editing) {
      updateService(editing.id, form)
      toast.success("Jasa diperbarui")
    } else {
      addService(form)
      toast.success("Jasa ditambahkan")
    }
    setOpen(false)
  }

  return (
    <>
      <PageHeader
        title="Master Vendor / Jasa"
        description="Biaya jahit (CMT), sablon, bordir, dan finishing per pcs dari vendor Anda."
        action={
          <Button onClick={openNew}>
            <Plus className="size-4" /> Tambah Jasa
          </Button>
        }
      />

      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Jasa</TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead className="text-right">Biaya / pcs</TableHead>
              <TableHead className="w-24 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {services.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  <Scissors className="mx-auto mb-2 size-6 opacity-40" />
                  Belum ada jasa. Klik “Tambah Jasa”.
                </TableCell>
              </TableRow>
            )}
            {services.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-normal">
                    {SERVICE_TYPE_LABEL[s.type]}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{s.vendorName || "—"}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatIDR(s.costPerPcs)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(s)} aria-label="Edit">
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        removeService(s.id)
                        toast.success("Jasa dihapus")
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
            <DialogTitle>{editing ? "Edit Jasa" : "Tambah Jasa"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Nama Jasa</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Jahit Kaos (CMT)"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Jenis</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm({ ...form, type: v as ServiceType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {SERVICE_TYPE_LABEL[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cost">Biaya / pcs</Label>
                <CurrencyInput
                  id="cost"
                  value={form.costPerPcs}
                  onChange={(v) => setForm({ ...form, costPerPcs: v })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="vendor">Nama Vendor (opsional)</Label>
              <Input
                id="vendor"
                value={form.vendorName}
                onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
                placeholder="Nama konveksi / vendor"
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
