"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { formatIDR, type PriceTier, getMarginSafetyLevel, calculateBEP } from "@/lib/costing"
import { Store, Users, Zap, TrendingUp, Calculator, Target, PackageCheck, type LucideIcon } from "lucide-react"
import { useMemo, useState } from "react"

export interface ProfitPrediction {
  tierKey: PriceTier["key"]
  tierLabel: string
  pricePerUnit: number
  totalRevenue: number
  totalHpp: number
  totalOperational: number
  totalMarketplaceFee: number
  netProfit: number
  marginPct: number
}

export function calculatePredictions(tiers: PriceTier[], hpp: number, estimatedUnits: number): ProfitPrediction[] {
  return tiers.map(tier => ({
    tierKey: tier.key,
    tierLabel: tier.label,
    pricePerUnit: tier.roundedPrice,
    totalRevenue: tier.roundedPrice * estimatedUnits,
    totalHpp: hpp * estimatedUnits,
    totalOperational: tier.operationalCost * estimatedUnits,
    totalMarketplaceFee: tier.marketplaceFee * estimatedUnits,
    netProfit: tier.profit * estimatedUnits,
    marginPct: tier.marginPct
  }))
}

const TIER_META: Record<
  PriceTier["key"],
  { icon: LucideIcon; accent: string; ring: string; badge: string }
> = {
  retail: {
    icon: Store,
    accent: "text-primary",
    ring: "border-primary/40 bg-primary/5",
    badge: "bg-primary text-primary-foreground",
  },
  reseller: {
    icon: Users,
    accent: "text-chart-5",
    ring: "border-chart-5/30 bg-chart-5/5",
    badge: "bg-chart-5 text-primary-foreground",
  },
  promo: {
    icon: Zap,
    accent: "text-warning-foreground",
    ring: "border-warning/40 bg-warning/10",
    badge: "bg-warning text-warning-foreground",
  },
}

export function PricingPanel({ 
  tiers, 
  hpp,
  estimatedUnits,
  onEstimatedUnitsChange
}: { 
  tiers: PriceTier[]; 
  hpp: number;
  estimatedUnits: number;
  onEstimatedUnitsChange: (v: number) => void;
}) {
  const invalid = hpp <= 0

  const [batchQty, setBatchQty] = useState(100)
  const [fixedCost, setFixedCost] = useState(0)
  const [bepTierKey, setBepTierKey] = useState<PriceTier["key"]>("retail")

  const predictions = useMemo(() => {
    if (invalid) return []
    return calculatePredictions(tiers, hpp, estimatedUnits)
  }, [tiers, hpp, estimatedUnits, invalid])

  const bepResult = useMemo(() => {
    if (invalid) return null
    const selectedTier = tiers.find(t => t.key === bepTierKey)
    if (!selectedTier || selectedTier.roundedPrice <= 0) return null
    return calculateBEP(hpp, selectedTier.roundedPrice, batchQty, fixedCost)
  }, [invalid, tiers, bepTierKey, hpp, batchQty, fixedCost])

  const maxProfit = useMemo(() => {
    if (predictions.length === 0) return 0;
    return Math.max(...predictions.map(p => p.netProfit))
  }, [predictions])

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {tiers.map((tier) => {
          const meta = TIER_META[tier.key]
          const Icon = meta.icon
          const unprofitable = tier.roundedPrice <= 0 || tier.profit < 0
          return (
            <Card key={tier.key} className={cn("border", meta.ring)}>
              <CardHeader className="space-y-2 pb-3">
                <div className="flex items-center justify-between">
                  <div className={cn("flex items-center gap-2 font-semibold", meta.accent)}>
                    <Icon className="size-4" />
                    <span className="text-sm">{tier.label}</span>
                  </div>
                  <Badge className={cn("font-mono text-[0.7rem]", meta.badge)}>
                    {tier.marginPct}%
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{tier.description}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="text-[0.7rem] uppercase tracking-wide text-muted-foreground">
                    Harga Jual
                  </div>
                  <div
                    className={cn(
                      "font-mono text-2xl font-bold tabular-nums",
                      unprofitable ? "text-destructive" : meta.accent,
                    )}
                  >
                    {invalid ? "—" : formatIDR(tier.roundedPrice)}
                  </div>
                </div>
                <dl className="space-y-1.5 border-t pt-3 text-xs">
                  <Row label="Laba bersih / pcs" value={formatIDR(tier.profit)} strong />
                  <Row label="Biaya operasional" value={formatIDR(tier.operationalCost)} />
                  <Row label="Komisi marketplace" value={formatIDR(tier.marketplaceFee)} />
                </dl>
                {!invalid && (() => {
                  const safety = getMarginSafetyLevel(tier.marginPct)
                  const safetyColors = {
                    danger: "bg-red-500/10 text-red-600 border-red-500/20",
                    warning: "bg-amber-500/10 text-amber-600 border-amber-500/20",
                    safe: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
                  }
                  const safetyIcons = { danger: "🔴", warning: "🟡", safe: "🟢" }
                  return (
                    <div className={cn("flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[0.7rem] font-medium", safetyColors[safety.level])}>
                      <span>{safetyIcons[safety.level]}</span>
                      <span>{safety.description}</span>
                    </div>
                  )
                })()}
                {unprofitable && !invalid && (
                  <p className="rounded-md bg-destructive/10 px-2 py-1.5 text-[0.7rem] text-destructive">
                    Margin + biaya melebihi harga. Turunkan target atau tinjau HPP.
                  </p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="size-5 text-primary" />
            <CardTitle>Simulasi Prediksi Keuntungan</CardTitle>
          </div>
          <CardDescription>
            Estimasi total keuntungan dan biaya berdasarkan jumlah target penjualan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-end gap-4 max-w-sm">
            <div className="space-y-2 flex-1">
              <Label htmlFor="estimatedUnits" className="text-xs text-muted-foreground">
                Estimasi Jumlah Unit Terjual
              </Label>
              <div className="relative">
                <Calculator className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="estimatedUnits"
                  type="number"
                  min="1"
                  value={estimatedUnits || ""}
                  onChange={(e) => onEstimatedUnitsChange(Number(e.target.value) || 0)}
                  className="pl-9 font-mono"
                />
              </div>
            </div>
          </div>

          {invalid ? (
            <div className="rounded-md bg-muted p-6 text-center text-sm text-muted-foreground">
              Masukkan detail produk dan HPP yang valid untuk melihat simulasi.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm whitespace-nowrap">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Skenario</th>
                    <th className="pb-3 pr-4 font-medium text-right">Harga Jual / Unit</th>
                    <th className="pb-3 pr-4 font-medium text-right">Total Omzet</th>
                    <th className="pb-3 pr-4 font-medium text-right">Total HPP</th>
                    <th className="pb-3 pr-4 font-medium text-right">Biaya Operasional</th>
                    <th className="pb-3 pr-4 font-medium text-right">Komisi Marketplace</th>
                    <th className="pb-3 font-medium text-right">Keuntungan Bersih</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {predictions.map((p) => {
                    const isBest = p.netProfit === maxProfit && p.netProfit > 0
                    const meta = TIER_META[p.tierKey]
                    const Icon = meta.icon
                    
                    return (
                      <tr 
                        key={p.tierKey} 
                        className={cn(
                          "transition-colors hover:bg-muted/50",
                          isBest && "bg-primary/5"
                        )}
                      >
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-2">
                            <Icon className={cn("size-4", meta.accent)} />
                            <div>
                              <span className="font-medium block">{p.tierLabel}</span>
                              <span className="text-[0.65rem] text-muted-foreground">Margin: {p.marginPct}%</span>
                            </div>
                            {isBest && (
                              <Badge variant="outline" className="ml-2 text-[0.65rem] uppercase tracking-wider text-primary border-primary/20 bg-primary/10">
                                Terbaik
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-4 pr-4 text-right font-mono text-muted-foreground">
                          {formatIDR(p.pricePerUnit)}
                        </td>
                        <td className="py-4 pr-4 text-right font-mono font-medium">
                          {formatIDR(p.totalRevenue)}
                        </td>
                        <td className="py-4 pr-4 text-right font-mono text-muted-foreground">
                          {formatIDR(p.totalHpp)}
                        </td>
                        <td className="py-4 pr-4 text-right font-mono text-muted-foreground">
                          {formatIDR(p.totalOperational)}
                        </td>
                        <td className="py-4 pr-4 text-right font-mono text-muted-foreground">
                          {formatIDR(p.totalMarketplaceFee)}
                        </td>
                        <td className={cn("py-4 text-right font-mono font-bold", meta.accent)}>
                          {formatIDR(p.netProfit)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Target className="size-5 text-primary" />
            <CardTitle>Kalkulator Titik Impas (BEP)</CardTitle>
          </div>
          <CardDescription>
            Hitung berapa minimal unit yang harus terjual agar balik modal dari batch produksi.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3 max-w-2xl">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Total Produksi (Batch)</Label>
              <div className="relative">
                <PackageCheck className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  type="number" min="1"
                  value={batchQty || ""}
                  onChange={(e) => setBatchQty(Number(e.target.value) || 0)}
                  className="pl-9 font-mono"
                  placeholder="100"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Biaya Tetap / Release (Opsional)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-2.5 text-xs text-muted-foreground">Rp</span>
                <Input
                  type="number" min="0"
                  value={fixedCost || ""}
                  onChange={(e) => setFixedCost(Number(e.target.value) || 0)}
                  className="pl-9 font-mono"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Skenario Harga Jual</Label>
              <select
                value={bepTierKey}
                onChange={(e) => setBepTierKey(e.target.value as PriceTier["key"])}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
              >
                {tiers.map(t => (
                  <option key={t.key} value={t.key}>
                    {t.label} — {formatIDR(t.roundedPrice)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {invalid ? (
            <div className="rounded-md bg-muted p-6 text-center text-sm text-muted-foreground">
              Masukkan detail produk dan HPP yang valid untuk menghitung BEP.
            </div>
          ) : bepResult ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border bg-muted/40 p-4 text-center">
                <div className="text-[0.7rem] uppercase tracking-wide text-muted-foreground">Total Modal Batch</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
                  {formatIDR(bepResult.totalModalBatch)}
                </div>
                <div className="mt-0.5 text-[0.65rem] text-muted-foreground">
                  {formatIDR(hpp)} × {batchQty} pcs{fixedCost > 0 ? ` + ${formatIDR(fixedCost)}` : ""}
                </div>
              </div>
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                <div className="text-[0.7rem] uppercase tracking-wide text-muted-foreground">BEP Unit (Titik Impas)</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-primary">
                  {bepResult.bepUnits} pcs
                </div>
                <div className="mt-0.5 text-[0.65rem] text-muted-foreground">
                  Minimal terjual agar balik modal
                </div>
              </div>
              <div className="rounded-lg border bg-muted/40 p-4 text-center">
                <div className="text-[0.7rem] uppercase tracking-wide text-muted-foreground">Revenue di BEP</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
                  {formatIDR(bepResult.revenueAtBEP)}
                </div>
                <div className="mt-0.5 text-[0.65rem] text-muted-foreground">
                  {bepResult.bepUnits} pcs × {formatIDR(tiers.find(t => t.key === bepTierKey)?.roundedPrice ?? 0)}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-md bg-muted p-6 text-center text-sm text-muted-foreground">
              Harga jual skenario terpilih tidak valid.
            </div>
          )}

          {bepResult && bepResult.bepUnits > batchQty && (
            <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-[0.75rem] text-destructive">
              ⚠️ BEP ({bepResult.bepUnits} pcs) melebihi jumlah produksi batch ({batchQty} pcs). Batch ini tidak akan balik modal jika semua unit terjual dengan harga yang dipilih.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("font-mono tabular-nums", strong && "font-semibold text-foreground")}>
        {value}
      </dd>
    </div>
  )
}
