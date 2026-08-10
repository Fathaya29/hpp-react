import type { Material, Service, Packaging, Product, SizeKey } from "./types"
import { SIZE_MULTIPLIER, ALL_SIZES } from "./types"

export interface CostComponent {
  refId: string
  name: string
  detail: string // satuan / tipe / kategori
  quantity: number
  unitPrice: number
  subtotal: number
  wastePercentage?: number // % waste/scrap kain
}

export interface CostBreakdown {
  materials: CostComponent[]
  services: CostComponent[]
  packagings: CostComponent[]
  materialTotal: number
  serviceTotal: number
  packagingTotal: number
  hpp: number // Total HPP Dasar per 1 pcs
}

export interface PriceTier {
  key: "retail" | "reseller" | "promo"
  label: string
  description: string
  marginPct: number
  price: number
  roundedPrice: number
  profit: number // laba bersih per pcs setelah buffer op & marketplace
  operationalCost: number
  marketplaceFee: number
}

export interface PricingInput {
  targetMargin: number // % retail (dari user)
  operationalCostPct: number // % operasional/marketing
  marketplaceFeePct: number // % komisi marketplace
}

// Margin default untuk tier reseller/grosir & promo/flash sale
export const RESELLER_MARGIN = 35
export const PROMO_MARGIN = 12

export interface MasterMaps {
  materials: Map<string, Material>
  services: Map<string, Service>
  packagings: Map<string, Packaging>
}

/**
 * Hitung rincian HPP Dasar per 1 pcs produk dari komponen BOM.
 */
export function calculateBreakdown(product: Product, maps: MasterMaps): CostBreakdown {
  const materials: CostComponent[] = product.materials
    .map((line) => {
      const wastePct = line.wastePercentage ?? 0
      const wasteFactor = 1 + wastePct / 100
      if (line.isCustom) {
        const basePrice = line.customPrice || 0
        return {
          refId: line.refId,
          name: line.customName || "Bahan Kustom",
          detail: line.customDetail || "pcs",
          quantity: line.quantity,
          unitPrice: basePrice,
          subtotal: round2(line.quantity * basePrice * wasteFactor),
          wastePercentage: wastePct,
        }
      }
      const m = maps.materials.get(line.refId)
      if (!m) return null
      return {
        refId: line.refId,
        name: m.name,
        detail: m.unit.toLowerCase(),
        quantity: line.quantity,
        unitPrice: m.latestPrice,
        subtotal: round2(line.quantity * m.latestPrice * wasteFactor),
        wastePercentage: wastePct,
      }
    })
    .filter(Boolean) as CostComponent[]

  const services: CostComponent[] = product.services
    .map((line) => {
      if (line.isCustom) {
        return {
          refId: line.refId,
          name: line.customName || "Jasa Kustom",
          detail: line.customDetail || "pcs",
          quantity: line.quantity,
          unitPrice: line.customPrice || 0,
          subtotal: round2(line.quantity * (line.customPrice || 0)),
        }
      }
      const s = maps.services.get(line.refId)
      if (!s) return null
      return {
        refId: line.refId,
        name: s.name,
        detail: s.type,
        quantity: line.quantity,
        unitPrice: s.costPerPcs,
        subtotal: round2(line.quantity * s.costPerPcs),
      }
    })
    .filter(Boolean) as CostComponent[]

  const packagings: CostComponent[] = product.packagings
    .map((line) => {
      if (line.isCustom) {
        return {
          refId: line.refId,
          name: line.customName || "Packaging Kustom",
          detail: line.customDetail || "pcs",
          quantity: line.quantity,
          unitPrice: line.customPrice || 0,
          subtotal: round2(line.quantity * (line.customPrice || 0)),
        }
      }
      const p = maps.packagings.get(line.refId)
      if (!p) return null
      return {
        refId: line.refId,
        name: p.name,
        detail: p.category,
        quantity: line.quantity,
        unitPrice: p.price,
        subtotal: round2(line.quantity * p.price),
      }
    })
    .filter(Boolean) as CostComponent[]

  const materialTotal = sum(materials.map((c) => c.subtotal))
  const serviceTotal = sum(services.map((c) => c.subtotal))
  const packagingTotal = sum(packagings.map((c) => c.subtotal))

  return {
    materials,
    services,
    packagings,
    materialTotal,
    serviceTotal,
    packagingTotal,
    hpp: round2(materialTotal + serviceTotal + packagingTotal),
  }
}

/**
 * Hitung harga jual untuk satu tier.
 *
 * Rumus: margin, biaya operasional, dan komisi marketplace SEMUANYA dihitung
 * sebagai persentase dari HARGA JUAL (revenue). Sehingga:
 *
 *   Harga - HPP - (op% * Harga) - (fee% * Harga) = margin% * Harga
 *   => Harga * (1 - (op + fee + margin)/100) = HPP
 *   => Harga = HPP / (1 - (op + fee + margin)/100)
 *
 * Dengan begitu setelah membayar komisi marketplace & menutup biaya
 * operasional, laba bersih benar-benar = margin% dari harga jual.
 */
export function calculateTier(
  key: PriceTier["key"],
  label: string,
  description: string,
  marginPct: number,
  hpp: number,
  input: PricingInput,
): PriceTier {
  const divisor = 1 - (input.operationalCostPct + input.marketplaceFeePct + marginPct) / 100

  let price = 0
  if (divisor > 0 && hpp > 0) {
    price = hpp / divisor
  }

  const roundedPrice = roundToThousand(price)
  const operationalCost = round2((input.operationalCostPct / 100) * roundedPrice)
  const marketplaceFee = round2((input.marketplaceFeePct / 100) * roundedPrice)
  const profit = round2(roundedPrice - hpp - operationalCost - marketplaceFee)

  return {
    key,
    label,
    description,
    marginPct,
    price: round2(price),
    roundedPrice,
    profit,
    operationalCost,
    marketplaceFee,
  }
}

/**
 * Hasilkan 3 opsi rekomendasi harga jual.
 */
export function calculatePriceTiers(hpp: number, input: PricingInput): PriceTier[] {
  return [
    calculateTier(
      "retail",
      "Harga Retail",
      "Harga jual ke konsumen akhir (margin penuh).",
      input.targetMargin,
      hpp,
      input,
    ),
    calculateTier(
      "reseller",
      "Harga Reseller / Grosir",
      "Untuk reseller & pembelian grosir (margin menengah).",
      RESELLER_MARGIN,
      hpp,
      input,
    ),
    calculateTier(
      "promo",
      "Harga Promo / Flash Sale",
      "Harga terendah yang masih aman (margin minimal).",
      PROMO_MARGIN,
      hpp,
      input,
    ),
  ]
}

// ---- helpers ----
function sum(arr: number[]): number {
  return round2(arr.reduce((a, b) => a + b, 0))
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

// Pembulatan harga jual ke ribuan terdekat (kebiasaan retail Indonesia)
export function roundToThousand(n: number): number {
  return Math.ceil(n / 1000) * 1000
}

export function formatIDR(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0)
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(
    Number.isFinite(n) ? n : 0,
  )
}

// ---- Size Grading ----
export interface SizeHpp {
  size: SizeKey
  multiplierPct: number
  hpp: number
}

/**
 * Hitung HPP per ukuran berdasarkan multiplier size.
 * HPP Size = HPP Dasar × (1 + multiplier% / 100)
 */
export function calculateSizeGrading(hppBase: number): SizeHpp[] {
  return ALL_SIZES.map((size) => ({
    size,
    multiplierPct: SIZE_MULTIPLIER[size],
    hpp: round2(hppBase * (1 + SIZE_MULTIPLIER[size] / 100)),
  }))
}

// ---- Break-Even Point (BEP) ----
export interface BEPResult {
  totalModalBatch: number
  bepUnits: number
  revenueAtBEP: number
}

/**
 * Hitung Break-Even Point (Titik Impas) Batch Produksi.
 * @param hpp - HPP per pcs
 * @param sellingPrice - Harga jual per pcs (roundedPrice)
 * @param batchQty - Jumlah total produksi dalam batch
 * @param fixedCost - Total biaya tetap/operasional release (opsional)
 */
export function calculateBEP(
  hpp: number,
  sellingPrice: number,
  batchQty: number,
  fixedCost: number = 0,
): BEPResult {
  const totalModalBatch = round2(hpp * batchQty + fixedCost)

  let bepUnits = 0
  if (sellingPrice > 0) {
    bepUnits = Math.ceil(totalModalBatch / sellingPrice)
  }

  return {
    totalModalBatch,
    bepUnits,
    revenueAtBEP: round2(bepUnits * sellingPrice),
  }
}

// ---- Margin Safety Warning ----
export type MarginSafetyLevel = "danger" | "warning" | "safe"

export interface MarginSafety {
  level: MarginSafetyLevel
  label: string
  description: string
}

/**
 * Tentukan level keamanan margin berdasarkan margin net %.
 * - Merah (danger):  Margin < 20%
 * - Kuning (warning): Margin 20% - 40%
 * - Hijau (safe):    Margin > 40%
 */
export function getMarginSafetyLevel(marginPct: number): MarginSafety {
  if (marginPct < 20) {
    return {
      level: "danger",
      label: "Berisiko",
      description: "Margin Terlalu Berisiko!",
    }
  }
  if (marginPct <= 40) {
    return {
      level: "warning",
      label: "Hati-Hati",
      description: "Margin Menengah — Perlu Perhatian",
    }
  }
  return {
    level: "safe",
    label: "Aman",
    description: "Margin Aman",
  }
}
