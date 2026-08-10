"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { BomLine } from "@/lib/types"
import type { CostComponent } from "@/lib/costing"
import { formatIDR } from "@/lib/costing"
import { Plus, Trash2, type LucideIcon } from "lucide-react"

interface Option {
  id: string
  name: string
  unitPrice: number
  detail: string
}

export function BomSection({
  title,
  icon: Icon,
  lines,
  options,
  rows,
  subtotal,
  emptyLabel,
  unitSuffix,
  showWaste,
  onAdd,
  onChangeQty,
  onChangeWaste,
  onChangeRef,
  onRemove,
  onChangeCustom,
}: {
  title: string
  icon: LucideIcon
  lines: BomLine[]
  options: Option[]
  rows: CostComponent[]
  subtotal: number
  emptyLabel: string
  unitSuffix?: string
  showWaste?: boolean
  onAdd: () => void
  onChangeQty: (index: number, qty: number) => void
  onChangeWaste?: (index: number, wastePct: number) => void
  onChangeRef: (index: number, refId: string) => void
  onRemove: (index: number) => void
  onChangeCustom?: (index: number, fields: Partial<BomLine>) => void
}) {
  return (
    <Card className="py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 border-b px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-muted-foreground" />
          {title}
        </CardTitle>
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold tabular-nums">{formatIDR(subtotal)}</span>
          <Button size="sm" variant="outline" onClick={onAdd}>
            <Plus className="size-3.5" /> Tambah
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {lines.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">{emptyLabel}</p>
        ) : (
          <ul className="divide-y">
            {lines.map((line, index) => {
              const row = rows.find((r) => r.refId === line.refId)
              const selected = options.find((o) => o.id === line.refId)
              const detailLabel = line.isCustom ? line.customDetail : selected?.detail

              return (
                <li
                  key={index}
                  className="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:grid-cols-[1fr_7rem_9rem_auto]"
                >
                  <div className="space-y-2">
                    <Select
                      value={line.isCustom ? "custom" : (line.refId || undefined)}
                      onValueChange={(v) => {
                        if (v === "custom") {
                          const randId = `custom_${Math.random().toString(36).slice(2, 9)}`
                          onChangeCustom?.(index, {
                            isCustom: true,
                            refId: randId,
                            customName: "",
                            customPrice: 0,
                            customDetail: "pcs"
                          })
                        } else if (v) {
                          if (onChangeCustom) {
                            onChangeCustom(index, {
                              refId: v,
                              isCustom: false,
                              customName: undefined,
                              customPrice: undefined,
                              customDetail: undefined
                            })
                          } else {
                            onChangeRef(index, v)
                          }
                        }
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Pilih item…" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="custom" className="font-semibold text-primary">
                          ✨ + Item Kustom (Input Manual)
                        </SelectItem>
                        {options.map((o) => (
                          <SelectItem key={o.id} value={o.id}>
                            <span className="flex items-center gap-2">
                              {o.name}
                              <span className="text-xs text-muted-foreground">
                                {formatIDR(o.unitPrice)}/{o.detail.toLowerCase()}
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {line.isCustom && (
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          placeholder="Nama item kustom..."
                          value={line.customName || ""}
                          onChange={(e) =>
                            onChangeCustom?.(index, { customName: e.target.value })
                          }
                          className="h-8 text-xs"
                        />
                        <div className="relative">
                          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                            Rp
                          </span>
                          <Input
                            type="number"
                            placeholder="Harga..."
                            value={line.customPrice ?? ""}
                            onChange={(e) =>
                              onChangeCustom?.(index, {
                                customPrice: e.target.value === "" ? undefined : Number(e.target.value),
                              })
                            }
                            className="h-8 pl-6 text-xs font-mono text-right"
                          />
                        </div>
                        <Input
                          placeholder="Satuan (mis. pcs)..."
                          value={line.customDetail || ""}
                          onChange={(e) =>
                            onChangeCustom?.(index, { customDetail: e.target.value })
                          }
                          className="h-8 text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        value={line.quantity}
                        onChange={(e) =>
                          onChangeQty(index, e.target.value === "" ? 0 : Number(e.target.value))
                        }
                        className="w-full font-mono tabular-nums sm:w-24"
                        aria-label="Kuantitas"
                      />
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {detailLabel?.toLowerCase() ?? unitSuffix ?? ""}
                      </span>
                    </div>
                    {showWaste && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-muted-foreground">Waste</span>
                        <Input
                          type="number"
                          min={0}
                          value={line.wastePercentage ?? 5}
                          onChange={(e) =>
                            onChangeWaste?.(index, e.target.value === "" ? 0 : Number(e.target.value))
                          }
                          className="h-7 w-16 px-2 text-xs font-mono"
                          aria-label="Waste Percentage"
                        />
                        <span className="text-xs text-muted-foreground">%</span>
                      </div>
                    )}
                  </div>

                  <div className="hidden text-right sm:block">
                    <div className="font-mono text-sm tabular-nums">
                      {formatIDR(row?.subtotal ?? 0)}
                    </div>
                    {showWaste && (line.wastePercentage ?? 5) > 0 && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        (+{line.wastePercentage ?? 5}% waste)
                      </div>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemove(index)}
                    aria-label="Hapus baris"
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
