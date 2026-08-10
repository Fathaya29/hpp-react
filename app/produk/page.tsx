"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { useStore } from "@/components/store-provider"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { calculateBreakdown, calculatePriceTiers, formatIDR } from "@/lib/costing"
import type { Product } from "@/lib/types"
import { Plus, ArrowRight, Layers } from "lucide-react"

function newProductTemplate(): Omit<Product, "id"> {
  return {
    name: "Produk Baru",
    category: "",
    sku: "",
    note: "",
    targetMargin: 65,
    operationalCostPct: 10,
    marketplaceFeePct: 6,
    materials: [],
    services: [],
    packagings: [],
  }
}

export default function ProdukListPage() {
  const { products, maps, addProduct } = useStore()
  const router = useRouter()

  async function createProduct() {
    try {
      const p = await addProduct(newProductTemplate())
      toast.success("Produk baru dibuat")
      router.push(`/produk/${p.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat produk")
    }
  }

  return (
    <>
      <PageHeader
        title="Produk & Kalkulator HPP"
        description="Susun resep (Bill of Materials) tiap produk, hitung HPP otomatis, dan lihat rekomendasi harga jual."
        action={
          <Button onClick={createProduct}>
            <Plus className="size-4" /> Produk Baru
          </Button>
        }
      />

      {products.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <Layers className="size-8 text-muted-foreground/50" />
            <p className="text-muted-foreground">Belum ada produk. Buat produk pertama Anda.</p>
            <Button onClick={createProduct}>
              <Plus className="size-4" /> Produk Baru
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const breakdown = calculateBreakdown(product, maps)
            const tiers = calculatePriceTiers(breakdown.hpp, {
              targetMargin: product.targetMargin,
              operationalCostPct: product.operationalCostPct,
              marketplaceFeePct: product.marketplaceFeePct,
            })
            const components =
              product.materials.length + product.services.length + product.packagings.length
            return (
              <Card key={product.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-base">{product.name}</CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    {product.category && (
                      <Badge variant="secondary" className="font-normal">
                        {product.category}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">{components} komponen</span>
                  </div>
                </CardHeader>
                <CardContent className="mt-auto space-y-3">
                  <div className="rounded-md border bg-muted/40 p-3">
                    <div className="text-xs text-muted-foreground">HPP Dasar / pcs</div>
                    <div className="font-mono text-lg font-semibold tabular-nums">
                      {formatIDR(breakdown.hpp)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Harga Retail</span>
                    <span className="font-mono font-semibold tabular-nums text-primary">
                      {formatIDR(tiers[0].roundedPrice)}
                    </span>
                  </div>
                  <Button
                    render={<Link href={`/produk/${product.id}`} />}
                    variant="outline"
                    className="w-full"
                  >
                    Buka Kalkulator <ArrowRight className="size-4" />
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
