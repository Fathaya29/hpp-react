import type { Material, Service, Packaging, Product } from "./types"

export const sampleMaterials: Material[] = [
  { id: "mat_combed24", name: "Kain Cotton Combed 24s", unit: "KG", latestPrice: 115000, supplier: "Tekstil Bandung", updatedAt: new Date("2026-08-01").toISOString() },
  { id: "mat_combed30", name: "Kain Cotton Combed 30s", unit: "KG", latestPrice: 118000, supplier: "Tekstil Bandung", updatedAt: new Date("2026-08-01").toISOString() },
  { id: "mat_rib", name: "Kain Rib Leher", unit: "METER", latestPrice: 28000, supplier: "Tekstil Bandung", updatedAt: new Date("2026-08-01").toISOString() },
  { id: "mat_fleece", name: "Kain Fleece Cotton", unit: "KG", latestPrice: 95000, supplier: "Knit Solo", updatedAt: new Date("2026-08-01").toISOString() },
  { id: "mat_benang", name: "Benang Jahit Astra", unit: "ROLL", latestPrice: 12000, supplier: "Toko Jahit Jaya", updatedAt: new Date("2026-08-01").toISOString() },
]

export const sampleServices: Service[] = [
  { id: "srv_cmt_kaos", name: "Jahit Kaos (CMT)", type: "CMT", vendorName: "Konveksi Makmur", costPerPcs: 13000 },
  { id: "srv_cmt_hoodie", name: "Jahit Hoodie (CMT)", type: "CMT", vendorName: "Konveksi Makmur", costPerPcs: 28000 },
  { id: "srv_dtf", name: "Sablon DTF (per titik)", type: "SABLON", vendorName: "Sablon Kilat", costPerPcs: 15000 },
  { id: "srv_bordir", name: "Bordir Logo Dada", type: "BORDIR", vendorName: "Bordir Komputer 99", costPerPcs: 9000 },
  { id: "srv_finishing", name: "Finishing & QC", type: "FINISHING", vendorName: "Internal", costPerPcs: 3500 },
]

export const samplePackagings: Packaging[] = [
  { id: "pkg_hangtag", name: "Hangtag Art Carton", category: "HANGTAG", price: 1500 },
  { id: "pkg_label", name: "Label Woven Brand", category: "LABEL", price: 2200 },
  { id: "pkg_polybag", name: "Polybag Bening", category: "POLYBAG", price: 600 },
  { id: "pkg_ziplock", name: "Ziplock Frosted", category: "ZIPLOCK", price: 1300 },
  { id: "pkg_sticker", name: "Sticker Thank You", category: "STICKER", price: 700 },
]

export const sampleProducts: Product[] = [
  {
    id: "prd_kaos_oversize_v1",
    name: "Kaos Oversize Vol. 1",
    sku: "KOV1-BLK",
    category: "Kaos",
    note: "Cotton combed 24s, sablon DTF 1 titik depan.",
    targetMargin: 65,
    operationalCostPct: 10,
    marketplaceFeePct: 6,
    materials: [
      { refId: "mat_combed24", quantity: 0.35, wastePercentage: 5 }, // kg per pcs
      { refId: "mat_rib", quantity: 0.15, wastePercentage: 5 },
      { refId: "mat_benang", quantity: 0.1, wastePercentage: 5 },
    ],
    services: [
      { refId: "srv_cmt_kaos", quantity: 1 },
      { refId: "srv_dtf", quantity: 1 },
      { refId: "srv_finishing", quantity: 1 },
    ],
    packagings: [
      { refId: "pkg_hangtag", quantity: 1 },
      { refId: "pkg_label", quantity: 1 },
      { refId: "pkg_polybag", quantity: 1 },
    ],
  },
  {
    id: "prd_hoodie_basic",
    name: "Hoodie Basic Vol. 1",
    sku: "HB1-GRY",
    category: "Hoodie",
    note: "Fleece cotton, bordir logo dada.",
    targetMargin: 60,
    operationalCostPct: 12,
    marketplaceFeePct: 6,
    materials: [
      { refId: "mat_fleece", quantity: 0.8, wastePercentage: 5 },
      { refId: "mat_rib", quantity: 0.25, wastePercentage: 5 },
      { refId: "mat_benang", quantity: 0.2, wastePercentage: 5 },
    ],
    services: [
      { refId: "srv_cmt_hoodie", quantity: 1 },
      { refId: "srv_bordir", quantity: 1 },
      { refId: "srv_finishing", quantity: 1 },
    ],
    packagings: [
      { refId: "pkg_hangtag", quantity: 1 },
      { refId: "pkg_label", quantity: 1 },
      { refId: "pkg_ziplock", quantity: 1 },
      { refId: "pkg_sticker", quantity: 1 },
    ],
  },
]
