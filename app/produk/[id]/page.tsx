"use client"

import { use, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useStore } from "@/components/store-provider"
import { PageHeader } from "@/components/page-header"
import { BomSection } from "@/components/bom-builder"
import { PricingPanel } from "@/components/pricing-panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  calculateBreakdown,
  calculatePriceTiers,
  formatIDR,
  calculateSizeGrading,
  type PricingInput,
} from "@/lib/costing"
import type { BomLine, Product } from "@/lib/types"
import { exportToExcel, exportToPDF } from "@/lib/export"
import {
  ArrowLeft,
  Boxes,
  Scissors,
  Package,
  FileSpreadsheet,
  FileText,
  Sparkles,
  SlidersHorizontal,
  Ruler,
} from "lucide-react"
import { toast } from "sonner"

export default function ProductEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { materials, services, packagings, maps, getProduct, updateProduct, ready } = useStore()

  const product = getProduct(id)

  if (!ready) {
    return (
      <div className="mx-auto max-w-md py-24 text-center text-sm text-muted-foreground">
        Memuat produk...
      </div>
    )
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <p className="text-sm text-muted-foreground">Produk tidak ditemukan.</p>
        <Button
          render={<Link href="/produk" />}
          variant="outline"
          className="mt-4 bg-transparent"
        >
          <ArrowLeft className="size-4" /> Kembali ke daftar produk
        </Button>
      </div>
    )
  }

  return (
    <Editor
      key={product.id}
      product={product}
      materials={materials}
      services={services}
      packagings={packagings}
      maps={maps}
      updateProduct={updateProduct}
      onBack={() => router.push("/produk")}
    />
  )
}

function Editor({
  product,
  materials,
  services,
  packagings,
  maps,
  updateProduct,
  onBack,
}: {
  product: Product
  materials: ReturnType<typeof useStore>["materials"]
  services: ReturnType<typeof useStore>["services"]
  packagings: ReturnType<typeof useStore>["packagings"]
  maps: ReturnType<typeof useStore>["maps"]
  updateProduct: ReturnType<typeof useStore>["updateProduct"]
  onBack: () => void
}) {
  const [exporting, setExporting] = useState<"xlsx" | "pdf" | null>(null)
  const [estimatedUnits, setEstimatedUnits] = useState(100)

  function patch(p: Partial<Product>) {
    updateProduct(product.id, p)
  }

  // Helpers untuk mutasi baris BOM
  function makeHandlers(field: "materials" | "services" | "packagings") {
    const lines = product[field]
    return {
      onAdd: () => patch({ [field]: [...lines, { refId: "", quantity: 1 }] } as Partial<Product>),
      onRemove: (index: number) =>
        patch({ [field]: lines.filter((_, i) => i !== index) } as Partial<Product>),
      onChangeQty: (index: number, qty: number) =>
        patch({
          [field]: lines.map((l, i) => (i === index ? { ...l, quantity: qty } : l)),
        } as Partial<Product>),
      onChangeWaste: (index: number, wastePct: number) =>
        patch({
          [field]: lines.map((l, i) => (i === index ? { ...l, wastePercentage: wastePct } : l)),
        } as Partial<Product>),
      onChangeRef: (index: number, refId: string) =>
        patch({
          [field]: lines.map((l, i) => (i === index ? { ...l, refId } : l)),
        } as Partial<Product>),
      onChangeCustom: (index: number, fields: Partial<BomLine>) =>
        patch({
          [field]: lines.map((l, i) => (i === index ? { ...l, ...fields } : l)),
        } as Partial<Product>),
    }
  }

  const breakdown = useMemo(() => calculateBreakdown(product, maps), [product, maps])

  const pricingInput: PricingInput = {
    targetMargin: product.targetMargin,
    operationalCostPct: product.operationalCostPct,
    marketplaceFeePct: product.marketplaceFeePct,
  }
  const tiers = useMemo(
    () => calculatePriceTiers(breakdown.hpp, pricingInput),
    [breakdown.hpp, pricingInput.targetMargin, pricingInput.operationalCostPct, pricingInput.marketplaceFeePct],
  )

  const sizeGrading = useMemo(() => calculateSizeGrading(breakdown.hpp), [breakdown.hpp])
  const sizeTiers = useMemo(() => {
    return sizeGrading.map((sg) => {
      const divisor =
        1 -
        (product.operationalCostPct + product.marketplaceFeePct + product.targetMargin) / 100
      let price = 0
      if (divisor > 0 && sg.hpp > 0) {
        price = sg.hpp / divisor
      }
      return {
        ...sg,
        estimatedRetail: Math.ceil(price / 1000) * 1000,
      }
    })
  }, [sizeGrading, product.operationalCostPct, product.marketplaceFeePct, product.targetMargin])

  const materialOptions = materials.map((m) => ({
    id: m.id,
    name: m.name,
    unitPrice: m.latestPrice,
    detail: m.unit,
  }))
  const serviceOptions = services.map((s) => ({
    id: s.id,
    name: s.name,
    unitPrice: s.costPerPcs,
    detail: s.type,
  }))
  const packagingOptions = packagings.map((p) => ({
    id: p.id,
    name: p.name,
    unitPrice: p.price,
    detail: p.category,
  }))

  async function handleExport(kind: "xlsx" | "pdf") {
    try {
      setExporting(kind)
      if (kind === "xlsx") await exportToExcel({ product, maps, estimatedUnits })
      else await exportToPDF({ product, maps, estimatedUnits })
      toast.success(`Costing sheet ${kind.toUpperCase()} berhasil diunduh`)
    } catch (err) {
      console.error("[v0] export error:", err)
      toast.error("Gagal mengekspor dokumen")
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={product.name}
        description={product.sku ? `SKU ${product.sku}` : "Product Costing Sheet"}
        backHref="/produk"
      >
        <Button variant="outline" onClick={() => handleExport("xlsx")} disabled={exporting !== null}>
          <FileSpreadsheet className="size-4" />
          {exporting === "xlsx" ? "Menyiapkan…" : "Excel"}
        </Button>
        <Button variant="outline" onClick={() => handleExport("pdf")} disabled={exporting !== null}>
          <FileText className="size-4" />
          {exporting === "pdf" ? "Menyiapkan…" : "PDF"}
        </Button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        {/* Kolom kiri: identitas & BOM */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Informasi Produk</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama Produk">
                <Input value={product.name} onChange={(e) => patch({ name: e.target.value })} />
              </Field>
              <Field label="SKU">
                <Input
                  value={product.sku ?? ""}
                  onChange={(e) => patch({ sku: e.target.value })}
                  placeholder="mis. KO-OVS-01"
                />
              </Field>
              <Field label="Kategori">
                <Input
                  value={product.category ?? ""}
                  onChange={(e) => patch({ category: e.target.value })}
                  placeholder="mis. Kaos"
                />
              </Field>
              <Field label="Catatan">
                <Input
                  value={product.note ?? ""}
                  onChange={(e) => patch({ note: e.target.value })}
                  placeholder="opsional"
                />
              </Field>
            </CardContent>
          </Card>

          <BomSection
            title="Bahan Baku"
            icon={Boxes}
            lines={product.materials}
            options={materialOptions}
            rows={breakdown.materials}
            subtotal={breakdown.materialTotal}
            emptyLabel="Belum ada bahan. Klik Tambah untuk memilih dari master bahan baku."
            showWaste={true}
            {...makeHandlers("materials")}
          />
          <BomSection
            title="Vendor / Jasa"
            icon={Scissors}
            lines={product.services}
            options={serviceOptions}
            rows={breakdown.services}
            subtotal={breakdown.serviceTotal}
            emptyLabel="Belum ada jasa. Tambahkan biaya jahit, sablon, bordir, atau finishing."
            {...makeHandlers("services")}
          />
          <BomSection
            title="Packaging & Aksesoris"
            icon={Package}
            lines={product.packagings}
            options={packagingOptions}
            rows={breakdown.packagings}
            subtotal={breakdown.packagingTotal}
            emptyLabel="Belum ada packaging. Tambahkan label, hangtag, ziplock, box, dll."
            {...makeHandlers("packagings")}
          />
        </div>

        {/* Kolom kanan: ringkasan HPP + konfigurasi (sticky) */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="space-y-1 py-5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <Sparkles className="size-3.5" /> Total HPP Dasar / pcs
              </div>
              <div className="font-mono text-3xl font-bold tabular-nums text-primary">
                {formatIDR(breakdown.hpp)}
              </div>
              <div className="flex justify-center gap-3 pt-1 text-[0.7rem] text-muted-foreground">
                <span>Bahan {formatIDR(breakdown.materialTotal)}</span>
                <span>Jasa {formatIDR(breakdown.serviceTotal)}</span>
                <span>Pack {formatIDR(breakdown.packagingTotal)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <SlidersHorizontal className="size-4 text-muted-foreground" /> Konfigurasi Harga
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <PercentField
                label="Target Margin Retail"
                value={product.targetMargin}
                onChange={(v) => patch({ targetMargin: v })}
              />
              <PercentField
                label="Biaya Operasional / Marketing"
                value={product.operationalCostPct}
                onChange={(v) => patch({ operationalCostPct: v })}
              />
              <PercentField
                label="Komisi Marketplace"
                value={product.marketplaceFeePct}
                onChange={(v) => patch({ marketplaceFeePct: v })}
              />
              <Separator />
              <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
                Margin, biaya operasional, dan komisi dihitung dari harga jual, sehingga laba bersih
                benar-benar sebesar margin yang ditargetkan.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Komparasi HPP per Ukuran */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Ruler className="size-4 text-primary" />
          <h2 className="text-sm font-semibold">Komparasi HPP per Ukuran</h2>
          <span className="text-xs text-muted-foreground">Grading size S, M, L, XL, XXL</span>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground uppercase">
                    <th className="pb-3 font-medium">Ukuran</th>
                    <th className="pb-3 font-medium text-right">Multiplier</th>
                    <th className="pb-3 font-medium text-right">HPP Dasar / Pcs</th>
                    <th className="pb-3 font-medium text-right">Estimasi Retail (Margin {product.targetMargin}%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sizeTiers.map((st) => (
                    <tr key={st.size} className="hover:bg-muted/50 transition-colors">
                      <td className="py-3 font-bold text-foreground">Size {st.size}</td>
                      <td className="py-3 text-right font-mono text-muted-foreground">
                        {st.multiplierPct > 0 ? `+${st.multiplierPct}%` : "Standar (0%)"}
                      </td>
                      <td className="py-3 text-right font-mono font-medium">
                        {formatIDR(st.hpp)}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-primary">
                        {formatIDR(st.estimatedRetail)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-[0.7rem] text-muted-foreground italic">
              * Konsumsi bahan untuk size jumbo (XL = +10%, XXL = +20% dari kebutuhan size standar M/L) ditambahkan secara otomatis pada kalkulasi HPP di atas.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Rekomendasi harga jual */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Rekomendasi Harga Jual</h2>
          <span className="text-xs text-muted-foreground">3-tier berdasarkan HPP & konfigurasi standar (M/L)</span>
        </div>
        <PricingPanel
          tiers={tiers}
          hpp={breakdown.hpp}
          estimatedUnits={estimatedUnits}
          onEstimatedUnitsChange={setEstimatedUnits}
        />
      </section>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  )
}

function PercentField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs text-muted-foreground">{label}</Label>
        <span className="font-mono text-xs font-semibold tabular-nums">{value}%</span>
      </div>
      <div className="relative">
        <Input
          type="number"
          min={0}
          max={100}
          step="any"
          value={value}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
          className="pr-7 font-mono tabular-nums"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          %
        </span>
      </div>
    </div>
  )
}
