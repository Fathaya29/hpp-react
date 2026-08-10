// Tipe data bersama untuk aplikasi (dipakai store client & kalkulasi).
// Sejalan dengan prisma/schema.prisma.

export type MaterialUnit = "METER" | "YARD" | "KG" | "PCS" | "ROLL" | "LUSIN"

export type ServiceType = "CMT" | "SABLON" | "BORDIR" | "FINISHING" | "WASHING" | "LAINNYA"

export type PackagingCategory =
  | "LABEL"
  | "HANGTAG"
  | "ZIPLOCK"
  | "BOX"
  | "POLYBAG"
  | "STICKER"
  | "LAINNYA"

export interface Material {
  id: string
  name: string
  unit: MaterialUnit
  latestPrice: number
  supplier?: string
  note?: string
  updatedAt?: Date | string
}

export interface Service {
  id: string
  name: string
  type: ServiceType
  vendorName?: string
  costPerPcs: number
  note?: string
  updatedAt?: Date | string
}

export interface Packaging {
  id: string
  name: string
  category: PackagingCategory
  price: number
  note?: string
  updatedAt?: Date | string
}

// Baris BOM (per 1 pcs produk)
export interface BomLine {
  refId: string // id material/service/packaging
  quantity: number
  wastePercentage?: number
  isCustom?: boolean
  customName?: string
  customPrice?: number
  customDetail?: string
}

export interface Product {
  id: string
  name: string
  sku?: string
  category?: string
  note?: string
  // konfigurasi harga
  targetMargin: number // % retail
  operationalCostPct: number // % operasional/marketing
  marketplaceFeePct: number // % komisi marketplace
  // BOM
  materials: BomLine[]
  services: BomLine[]
  packagings: BomLine[]
}

export const MATERIAL_UNIT_LABEL: Record<MaterialUnit, string> = {
  METER: "meter",
  YARD: "yard",
  KG: "kg",
  PCS: "pcs",
  ROLL: "roll",
  LUSIN: "lusin",
}

export const SERVICE_TYPE_LABEL: Record<ServiceType, string> = {
  CMT: "Jahit (CMT)",
  SABLON: "Sablon",
  BORDIR: "Bordir",
  FINISHING: "Finishing",
  WASHING: "Washing",
  LAINNYA: "Lainnya",
}

export const PACKAGING_CATEGORY_LABEL: Record<PackagingCategory, string> = {
  LABEL: "Label",
  HANGTAG: "Hangtag",
  ZIPLOCK: "Ziplock",
  BOX: "Box",
  POLYBAG: "Polybag",
  STICKER: "Sticker",
  LAINNYA: "Lainnya",
}

// ---- Size Grading ----
export type SizeKey = "S" | "M" | "L" | "XL" | "XXL"

/** Multiplier konsumsi bahan (%) di atas size standar (M/L = 0%). */
export const SIZE_MULTIPLIER: Record<SizeKey, number> = {
  S: 0,
  M: 0,
  L: 0,
  XL: 10,
  XXL: 20,
}

export const SIZE_LABELS: Record<SizeKey, string> = {
  S: "S",
  M: "M",
  L: "L",
  XL: "XL",
  XXL: "XXL",
}

export const ALL_SIZES: SizeKey[] = ["S", "M", "L", "XL", "XXL"]
