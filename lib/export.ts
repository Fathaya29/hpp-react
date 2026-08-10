import type { Product } from "./types"
import {
  calculateBreakdown,
  calculatePriceTiers,
  formatIDR,
  calculateSizeGrading,
  type MasterMaps,
} from "./costing"

interface ExportPayload {
  product: Product
  maps: MasterMaps
  estimatedUnits?: number
}

const SECTION_LABEL = {
  materials: "Bahan Baku",
  services: "Vendor / Jasa",
  packagings: "Packaging & Aksesoris",
} as const

/**
 * Ekspor Product Costing Sheet ke Excel (.xlsx) menggunakan exceljs.
 */
export async function exportToExcel({ product, maps, estimatedUnits = 100 }: ExportPayload) {
  const ExcelJS = (await import("exceljs")).default
  const breakdown = calculateBreakdown(product, maps)
  const tiers = calculatePriceTiers(breakdown.hpp, {
    targetMargin: product.targetMargin,
    operationalCostPct: product.operationalCostPct,
    marketplaceFeePct: product.marketplaceFeePct,
  })

  const wb = new ExcelJS.Workbook()
  wb.creator = "HPP Studio"
  wb.created = new Date()

  const ws = wb.addWorksheet("Costing Sheet", {
    views: [{ showGridLines: false }],
  })
  ws.columns = [
    { width: 30 }, // A
    { width: 12 }, // B
    { width: 12 }, // C
    { width: 16 }, // D
    { width: 18 }, // E
  ]

  const brand = "3730A3"
  const light = "EEF0FB"

  function titleRow(text: string) {
    const row = ws.addRow([text])
    ws.mergeCells(`A${row.number}:E${row.number}`)
    row.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } }
    row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: brand } }
    row.height = 24
    row.alignment = { vertical: "middle", horizontal: "left" }
    ws.getCell(`A${row.number}`).alignment = { vertical: "middle", indent: 1 }
  }

  function sectionHeader(cells: string[]) {
    const row = ws.addRow(cells)
    row.font = { bold: true, color: { argb: "FF1F2937" } }
    row.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: light } }
      cell.border = { bottom: { style: "thin", color: { argb: "FFCBD5E1" } } }
    })
  }

  titleRow(`PRODUCT COSTING SHEET`)
  ws.addRow([`Produk`, product.name])
  if (product.sku) ws.addRow([`SKU`, product.sku])
  if (product.category) ws.addRow([`Kategori`, product.category])
  ws.addRow([`Tanggal`, new Date().toLocaleDateString("id-ID")])
  ws.addRow([])

  const sections = [
    { key: "materials", rows: breakdown.materials, hasWaste: true },
    { key: "services", rows: breakdown.services, hasWaste: false },
    { key: "packagings", rows: breakdown.packagings, hasWaste: false },
  ] as const

  for (const section of sections) {
    if (section.hasWaste) {
      sectionHeader(["Bahan Baku", "Qty", "Waste %", "Harga Satuan", "Subtotal"])
      for (const c of section.rows) {
        const row = ws.addRow([c.name, c.quantity, `${c.wastePercentage ?? 5}%`, c.unitPrice, c.subtotal])
        row.getCell(4).numFmt = '"Rp"#,##0'
        row.getCell(5).numFmt = '"Rp"#,##0'
      }
    } else {
      sectionHeader([SECTION_LABEL[section.key], "Qty", "", "Harga Satuan", "Subtotal"])
      for (const c of section.rows) {
        const row = ws.addRow([c.name, c.quantity, "", c.unitPrice, c.subtotal])
        row.getCell(4).numFmt = '"Rp"#,##0'
        row.getCell(5).numFmt = '"Rp"#,##0'
      }
    }
    if (section.rows.length === 0) ws.addRow(["(kosong)"])
    ws.addRow([])
  }

  const hppRow = ws.addRow(["TOTAL HPP DASAR / PCS", "", "", "", breakdown.hpp])
  ws.mergeCells(`A${hppRow.number}:D${hppRow.number}`)
  hppRow.font = { bold: true, size: 12 }
  hppRow.getCell(5).numFmt = '"Rp"#,##0'
  hppRow.getCell(5).font = { bold: true, size: 12 }
  ws.addRow([])

  sectionHeader(["REKOMENDASI HARGA JUAL", "Margin", "Laba/pcs", "Harga Jual", "BEP Unit (Batch)"])
  for (const t of tiers) {
    const totalModal = breakdown.hpp * estimatedUnits
    const bepUnit = t.roundedPrice > 0 ? Math.ceil(totalModal / t.roundedPrice) : 0
    const row = ws.addRow([t.label, t.marginPct / 100, t.profit, t.roundedPrice, `${bepUnit} pcs`])
    row.getCell(2).numFmt = "0%"
    row.getCell(3).numFmt = '"Rp"#,##0'
    row.getCell(4).numFmt = '"Rp"#,##0'
    row.getCell(4).font = { bold: true }
    row.getCell(5).alignment = { horizontal: "right" }
  }
  ws.addRow([])
  ws.addRow([
    "Asumsi: Op.",
    product.operationalCostPct / 100,
    "Komisi MP",
    product.marketplaceFeePct / 100,
  ])
  const assumptionRow = ws.lastRow!
  assumptionRow.getCell(2).numFmt = "0%"
  assumptionRow.getCell(4).numFmt = "0%"
  assumptionRow.font = { italic: true, color: { argb: "FF6B7280" } }

  ws.addRow([])
  titleRow("KOMPARASI HPP PER UKURAN (SIZE GRADING)")
  sectionHeader(["Ukuran", "Multiplier", "", "HPP Dasar", "Estimasi Retail"])
  const sizeGrading = calculateSizeGrading(breakdown.hpp)
  for (const sg of sizeGrading) {
    const divisor =
      1 -
      (product.operationalCostPct + product.marketplaceFeePct + product.targetMargin) / 100
    let price = 0
    if (divisor > 0 && sg.hpp > 0) {
      price = sg.hpp / divisor
    }
    const estRetail = Math.ceil(price / 1000) * 1000
    const row = ws.addRow([
      `Size ${sg.size}`,
      sg.multiplierPct > 0 ? `+${sg.multiplierPct}%` : "Standar (0%)",
      "",
      sg.hpp,
      estRetail,
    ])
    row.getCell(4).numFmt = '"Rp"#,##0'
    row.getCell(5).numFmt = '"Rp"#,##0'
    row.getCell(5).font = { bold: true }
  }

  ws.addRow([])
  titleRow("SIMULASI PREDIKSI KEUNTUNGAN & BEP BATCH")
  ws.addRow([`Estimasi Unit Terjual: ${estimatedUnits} pcs`])
  ws.addRow([])

  sectionHeader(["Skenario", "Total Omzet", "Total HPP", "Total Laba Bersih", "BEP Unit"])
  for (const t of tiers) {
    const totalModal = breakdown.hpp * estimatedUnits
    const bepUnit = t.roundedPrice > 0 ? Math.ceil(totalModal / t.roundedPrice) : 0
    const row = ws.addRow([
      t.label,
      t.roundedPrice * estimatedUnits,
      breakdown.hpp * estimatedUnits,
      t.profit * estimatedUnits,
      `${bepUnit} pcs`,
    ])
    row.getCell(2).numFmt = '"Rp"#,##0'
    row.getCell(3).numFmt = '"Rp"#,##0'
    row.getCell(4).numFmt = '"Rp"#,##0'
    row.getCell(4).font = { bold: true }
    row.getCell(5).alignment = { horizontal: "right" }
  }
  ws.addRow([])

  const buffer = await wb.xlsx.writeBuffer()
  downloadBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${slug(product.name)}-costing.xlsx`,
  )
}

/**
 * Ekspor Product Costing Sheet ke PDF menggunakan jsPDF + autoTable.
 */
export async function exportToPDF({ product, maps, estimatedUnits = 100 }: ExportPayload) {
  const { jsPDF } = await import("jspdf")
  const autoTable = (await import("jspdf-autotable")).default

  const breakdown = calculateBreakdown(product, maps)
  const tiers = calculatePriceTiers(breakdown.hpp, {
    targetMargin: product.targetMargin,
    operationalCostPct: product.operationalCostPct,
    marketplaceFeePct: product.marketplaceFeePct,
  })

  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const brand: [number, number, number] = [55, 48, 163]
  const margin = 40
  const pageWidth = doc.internal.pageSize.getWidth()

  // Header banner
  doc.setFillColor(...brand)
  doc.rect(0, 0, pageWidth, 70, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(18)
  doc.text("Product Costing Sheet", margin, 34)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)
  doc.text("HPP Studio — Kalkulator HPP & Harga Jual", margin, 52)

  // Meta
  doc.setTextColor(30, 30, 30)
  doc.setFontSize(11)
  let y = 96
  doc.setFont("helvetica", "bold")
  doc.text(product.name, margin, y)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.setTextColor(110, 110, 110)
  const meta = [
    product.sku && `SKU: ${product.sku}`,
    product.category && `Kategori: ${product.category}`,
    `Tanggal: ${new Date().toLocaleDateString("id-ID")}`,
  ]
    .filter(Boolean)
    .join("   •   ")
  doc.text(meta, margin, y + 14)
  y += 34

  const sections = [
    { title: "Bahan Baku", rows: breakdown.materials, total: breakdown.materialTotal, hasWaste: true },
    { title: "Vendor / Jasa", rows: breakdown.services, total: breakdown.serviceTotal, hasWaste: false },
    { title: "Packaging & Aksesoris", rows: breakdown.packagings, total: breakdown.packagingTotal, hasWaste: false },
  ]

  for (const section of sections) {
    const head = section.hasWaste
      ? [[section.title, "Qty", "Waste %", "Harga Satuan", "Subtotal"]]
      : [[section.title, "Qty", "", "Harga Satuan", "Subtotal"]]

    autoTable(doc, {
      startY: y,
      head: head,
      body:
        section.rows.length > 0
          ? section.rows.map((c) => [
              c.name,
              String(c.quantity),
              section.hasWaste ? `${c.wastePercentage ?? 5}%` : "",
              formatIDR(c.unitPrice),
              formatIDR(c.subtotal),
            ])
          : [["(kosong)", "", "", "", ""]],
      foot: [["Subtotal", "", "", "", formatIDR(section.total)]],
      theme: "striped",
      headStyles: { fillColor: brand, halign: "left" },
      footStyles: { fillColor: [238, 240, 251], textColor: brand, fontStyle: "bold" },
      columnStyles: {
        1: { halign: "right", cellWidth: 50 },
        2: { halign: "right", cellWidth: 50 },
        3: { halign: "right", cellWidth: 90 },
        4: { halign: "right", cellWidth: 90 },
      },
      margin: { left: margin, right: margin },
      styles: { fontSize: 9, cellPadding: 5 },
    })
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14
  }

  // Total HPP
  doc.setFillColor(...brand)
  doc.roundedRect(margin, y, pageWidth - margin * 2, 30, 4, 4, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.text("TOTAL HPP DASAR / PCS", margin + 12, y + 19)
  doc.text(formatIDR(breakdown.hpp), pageWidth - margin - 12, y + 19, { align: "right" })
  y += 46

  // Pricing tiers + BEP
  autoTable(doc, {
    startY: y,
    head: [["Rekomendasi Harga Jual", "Margin", "Laba/pcs", "Harga Jual", "BEP Unit (Batch)"]],
    body: tiers.map((t) => {
      const totalModal = breakdown.hpp * estimatedUnits
      const bepUnit = t.roundedPrice > 0 ? Math.ceil(totalModal / t.roundedPrice) : 0
      return [t.label, `${t.marginPct}%`, formatIDR(t.profit), formatIDR(t.roundedPrice), `${bepUnit} pcs`]
    }),
    theme: "grid",
    headStyles: { fillColor: [31, 41, 55] },
    columnStyles: {
      1: { halign: "right", cellWidth: 60 },
      2: { halign: "right", cellWidth: 80 },
      3: { halign: "right", cellWidth: 90, fontStyle: "bold" },
      4: { halign: "right", cellWidth: 90 },
    },
    margin: { left: margin, right: margin },
    styles: { fontSize: 9, cellPadding: 6 },
  })
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14

  doc.setTextColor(110, 110, 110)
  doc.setFont("helvetica", "italic")
  doc.setFontSize(8)
  doc.text(
    `Asumsi — Biaya operasional/marketing: ${product.operationalCostPct}%  •  Komisi marketplace: ${product.marketplaceFeePct}%. Margin & biaya dihitung dari harga jual.`,
    margin,
    y,
    { maxWidth: pageWidth - margin * 2 },
  )

  y += 34
  if (y > doc.internal.pageSize.getHeight() - 180) {
    doc.addPage()
    y = margin
  }

  // Size Grading Table in PDF
  doc.setTextColor(30, 30, 30)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(12)
  doc.text("Komparasi HPP per Ukuran (Size Grading)", margin, y)
  y += 18

  const sizeGradingList = calculateSizeGrading(breakdown.hpp)
  autoTable(doc, {
    startY: y,
    head: [["Ukuran", "Multiplier", "HPP Dasar / Pcs", "Estimasi Retail"]],
    body: sizeGradingList.map((sg) => {
      const divisor =
        1 -
        (product.operationalCostPct + product.marketplaceFeePct + product.targetMargin) / 100
      let price = 0
      if (divisor > 0 && sg.hpp > 0) {
        price = sg.hpp / divisor
      }
      const estRetail = Math.ceil(price / 1000) * 1000
      return [
        `Size ${sg.size}`,
        sg.multiplierPct > 0 ? `+${sg.multiplierPct}%` : "Standar (0%)",
        formatIDR(sg.hpp),
        formatIDR(estRetail),
      ]
    }),
    theme: "grid",
    headStyles: { fillColor: brand },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: margin, right: margin },
    styles: { fontSize: 9, cellPadding: 6 },
  })
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14

  doc.save(`${slug(product.name)}-costing.pdf`)
}

function slug(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "produk"
  )
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
