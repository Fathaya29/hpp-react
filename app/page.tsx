"use client"

import Link from "next/link"
import { useStore } from "@/components/store-provider"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { calculateBreakdown, calculatePriceTiers, formatIDR } from "@/lib/costing"
import { Ruler, Scissors, Package, Shirt, ArrowRight, TrendingUp } from "lucide-react"

export default function DashboardPage() {
  const { materials, services, packagings, products, maps } = useStore()

  const stats = [
    { label: "Produk", value: products.length, icon: Shirt, href: "/produk" },
    { label: "Bahan Baku", value: materials.length, icon: Ruler, href: "/master/bahan" },
    { label: "Vendor / Jasa", value: services.length, icon: Scissors, href: "/master/jasa" },
    { label: "Packaging", value: packagings.length, icon: Package, href: "/master/packaging" },
  ]

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Ringkasan biaya produksi clothing line Anda. Pilih produk untuk menghitung HPP dan melihat rekomendasi harga jual."
        action={
          <Button render={<Link href="/produk" />}>
            Buka Kalkulator <ArrowRight className="size-4" />
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <Link key={s.label} href={s.href}>
              <Card className="transition-colors hover:border-primary/40">
                <CardContent className="flex items-center justify-between gap-3 py-1">
                  <div>
                    <div className="font-mono text-3xl font-semibold tabular-nums">{s.value}</div>
                    <div className="text-sm text-muted-foreground">{s.label}</div>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                    <Icon className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Produk & Estimasi Harga</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {products.map((product) => {
          const breakdown = calculateBreakdown(product, maps)
          const tiers = calculatePriceTiers(breakdown.hpp, {
            targetMargin: product.targetMargin,
            operationalCostPct: product.operationalCostPct,
            marketplaceFeePct: product.marketplaceFeePct,
          })
          const retail = tiers[0]
          return (
            <Card key={product.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle className="text-base">{product.name}</CardTitle>
                  <div className="mt-1 flex items-center gap-2">
                    {product.category && (
                      <Badge variant="secondary" className="font-normal">
                        {product.category}
                      </Badge>
                    )}
                    {product.sku && (
                      <span className="font-mono text-xs text-muted-foreground">{product.sku}</span>
                    )}
                  </div>
                </div>
                <Button render={<Link href={`/produk/${product.id}`} />} variant="ghost" size="sm">
                  Detail <ArrowRight className="size-3.5" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-end justify-between rounded-md border bg-muted/40 p-3">
                  <div>
                    <div className="text-xs text-muted-foreground">HPP Dasar / pcs</div>
                    <div className="font-mono text-xl font-semibold tabular-nums">
                      {formatIDR(breakdown.hpp)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                      <TrendingUp className="size-3" /> Retail
                    </div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-primary">
                      {formatIDR(retail.roundedPrice)}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 text-xs">
                  {tiers.map((t) => (
                    <div key={t.key} className="flex-1 rounded-md border p-2 text-center">
                      <div className="text-muted-foreground">{t.label.replace("Harga ", "")}</div>
                      <div className="mt-0.5 font-mono font-medium tabular-nums">
                        {formatIDR(t.roundedPrice)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </>
  )
}
