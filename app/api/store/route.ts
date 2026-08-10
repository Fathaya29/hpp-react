import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function numberValue(value: unknown, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function mapMaterial(material: any) {
  return { ...material, latestPrice: numberValue(material.latestPrice) }
}

function mapService(service: any) {
  return { ...service, costPerPcs: numberValue(service.costPerPcs) }
}

function mapPackaging(packaging: any) {
  return { ...packaging, price: numberValue(packaging.price) }
}

function mapBomLine(line: any, kind: "material" | "service" | "packaging") {
  const master = line[kind]
  return {
    refId: master?.id ?? `custom_${line.id}`,
    quantity: numberValue(line.quantity),
    ...(kind === "material" ? { wastePercentage: numberValue(line.wastePercentage, 5) } : {}),
    ...(line.customName || line.customPrice !== null
      ? {
          isCustom: true,
          customName: line.customName ?? "",
          customPrice: numberValue(line.customPrice),
          customDetail: line.customDetail ?? "pcs",
        }
      : {}),
  }
}

function mapProduct(product: any) {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku ?? "",
    category: product.category ?? "",
    note: product.note ?? "",
    targetMargin: numberValue(product.targetMargin),
    operationalCostPct: numberValue(product.operationalCostPct),
    marketplaceFeePct: numberValue(product.marketplaceFeePct),
    materials: product.materials.map((line: any) => mapBomLine(line, "material")),
    services: product.services.map((line: any) => mapBomLine(line, "service")),
    packagings: product.packagings.map((line: any) => mapBomLine(line, "packaging")),
  }
}

const productInclude = {
  materials: { include: { material: true } },
  services: { include: { service: true } },
  packagings: { include: { packaging: true } },
}

async function readStore() {
  const [materials, services, packagings, products] = await Promise.all([
    prisma.material.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.service.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.packaging.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.product.findMany({ include: productInclude, orderBy: { createdAt: "desc" } }),
  ])

  return {
    materials: materials.map(mapMaterial),
    services: services.map(mapService),
    packagings: packagings.map(mapPackaging),
    products: products.map(mapProduct),
  }
}

function cleanOptional(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null
}

function materialData(input: any) {
  return {
    name: String(input.name ?? "").trim(),
    unit: input.unit,
    latestPrice: numberValue(input.latestPrice),
    supplier: cleanOptional(input.supplier),
    note: cleanOptional(input.note),
  }
}

function serviceData(input: any) {
  return {
    name: String(input.name ?? "").trim(),
    type: input.type,
    vendorName: cleanOptional(input.vendorName),
    costPerPcs: numberValue(input.costPerPcs),
    note: cleanOptional(input.note),
  }
}

function packagingData(input: any) {
  return {
    name: String(input.name ?? "").trim(),
    category: input.category,
    price: numberValue(input.price),
    note: cleanOptional(input.note),
  }
}

function bomData(lines: any[], kind: "materials" | "services" | "packagings") {
  return lines.filter((line) => line.isCustom || line.refId).map((line) => {
    const isCustom = Boolean(line.isCustom)
    const base = {
      quantity: numberValue(line.quantity, 1),
      customName: isCustom ? cleanOptional(line.customName) : null,
      customPrice: isCustom ? numberValue(line.customPrice) : null,
      customDetail: isCustom ? cleanOptional(line.customDetail) : null,
    }

    if (kind === "materials") {
      return {
        ...base,
        materialId: isCustom ? null : line.refId,
        wastePercentage: numberValue(line.wastePercentage, 5),
      }
    }
    if (kind === "services") {
      return {
        ...base,
        serviceId: isCustom ? null : line.refId,
      }
    }
    return {
      ...base,
      packagingId: isCustom ? null : line.refId,
    }
  })
}

async function saveProduct(input: any, id?: string) {
  const data = {
    name: String(input.name ?? "Produk Baru").trim() || "Produk Baru",
    sku: cleanOptional(input.sku),
    category: cleanOptional(input.category),
    note: cleanOptional(input.note),
    targetMargin: numberValue(input.targetMargin, 65),
    operationalCostPct: numberValue(input.operationalCostPct, 10),
    marketplaceFeePct: numberValue(input.marketplaceFeePct, 6),
  }
  const materials = bomData(input.materials ?? [], "materials")
  const services = bomData(input.services ?? [], "services")
  const packagings = bomData(input.packagings ?? [], "packagings")

  // The app runtime uses Supabase Transaction Pooler. Interactive Prisma
  // transactions can expire there, so keep each write pooler-compatible.
  const product = id
    ? await prisma.product.update({ where: { id }, data })
    : await prisma.product.create({ data })

  if (id) {
    await prisma.productMaterial.deleteMany({ where: { productId: id } })
    await prisma.productService.deleteMany({ where: { productId: id } })
    await prisma.productPackaging.deleteMany({ where: { productId: id } })
  }

  if (materials.length) {
    await prisma.productMaterial.createMany({ data: materials.map((line: any) => ({ ...line, productId: product.id })) })
  }
  if (services.length) {
    await prisma.productService.createMany({ data: services.map((line: any) => ({ ...line, productId: product.id })) })
  }
  if (packagings.length) {
    await prisma.productPackaging.createMany({ data: packagings.map((line: any) => ({ ...line, productId: product.id })) })
  }

  return prisma.product.findUniqueOrThrow({ where: { id: product.id }, include: productInclude })
}

export async function GET() {
  try {
    return NextResponse.json(await readStore())
  } catch (error) {
    console.error("[api/store] GET", error)
    return NextResponse.json({ error: "Gagal memuat data dari database." }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (body.resource === "material") {
      const material = await prisma.material.create({ data: materialData(body.data) })
      return NextResponse.json(mapMaterial(material), { status: 201 })
    }
    if (body.resource === "service") {
      const service = await prisma.service.create({ data: serviceData(body.data) })
      return NextResponse.json(mapService(service), { status: 201 })
    }
    if (body.resource === "packaging") {
      const packaging = await prisma.packaging.create({ data: packagingData(body.data) })
      return NextResponse.json(mapPackaging(packaging), { status: 201 })
    }
    if (body.resource === "product") {
      return NextResponse.json(mapProduct(await saveProduct(body.data)), { status: 201 })
    }
    return NextResponse.json({ error: "Resource tidak dikenal." }, { status: 400 })
  } catch (error) {
    console.error("[api/store] POST", error)
    return NextResponse.json({ error: "Gagal menyimpan data." }, { status: 400 })
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const id = String(body.id)
    if (body.resource === "material") {
      const material = await prisma.material.update({ where: { id }, data: materialData(body.data) })
      return NextResponse.json(mapMaterial(material))
    }
    if (body.resource === "service") {
      const service = await prisma.service.update({ where: { id }, data: serviceData(body.data) })
      return NextResponse.json(mapService(service))
    }
    if (body.resource === "packaging") {
      const packaging = await prisma.packaging.update({ where: { id }, data: packagingData(body.data) })
      return NextResponse.json(mapPackaging(packaging))
    }
    if (body.resource === "product") {
      return NextResponse.json(mapProduct(await saveProduct({ ...body.data, id }, id)))
    }
    return NextResponse.json({ error: "Resource tidak dikenal." }, { status: 400 })
  } catch (error) {
    console.error("[api/store] PATCH", error)
    return NextResponse.json({ error: "Gagal memperbarui data." }, { status: 400 })
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json()
    const id = String(body.id)
    if (body.resource === "material") await prisma.material.delete({ where: { id } })
    else if (body.resource === "service") await prisma.service.delete({ where: { id } })
    else if (body.resource === "packaging") await prisma.packaging.delete({ where: { id } })
    else if (body.resource === "product") await prisma.product.delete({ where: { id } })
    else return NextResponse.json({ error: "Resource tidak dikenal." }, { status: 400 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[api/store] DELETE", error)
    return NextResponse.json({ error: "Data tidak dapat dihapus. Pastikan belum dipakai produk." }, { status: 409 })
  }
}
