"use client"

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import type { Material, Service, Packaging, Product } from "@/lib/types"
import type { MasterMaps } from "@/lib/costing"

interface StoreContextValue {
  materials: Material[]
  services: Service[]
  packagings: Packaging[]
  products: Product[]
  ready: boolean
  maps: MasterMaps

  addMaterial: (m: Omit<Material, "id">) => Promise<void>
  updateMaterial: (id: string, m: Partial<Material>) => Promise<void>
  removeMaterial: (id: string) => Promise<void>

  addService: (s: Omit<Service, "id">) => Promise<void>
  updateService: (id: string, s: Partial<Service>) => Promise<void>
  removeService: (id: string) => Promise<void>

  addPackaging: (p: Omit<Packaging, "id">) => Promise<void>
  updatePackaging: (id: string, p: Partial<Packaging>) => Promise<void>
  removePackaging: (id: string) => Promise<void>

  addProduct: (p: Omit<Product, "id">) => Promise<Product>
  updateProduct: (id: string, p: Partial<Product>) => Promise<void>
  removeProduct: (id: string) => Promise<void>
  getProduct: (id: string) => Product | undefined
}

const StoreContext = createContext<StoreContextValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [materials, setMaterials] = useState<Material[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [packagings, setPackagings] = useState<Packaging[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [ready, setReady] = useState(false)
  const productsRef = useRef<Product[]>([])
  const productQueues = useRef(new Map<string, Promise<void>>())
  const productSaveTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const productVersions = useRef(new Map<string, number>())

  useEffect(() => {
    fetch("/api/store")
      .then(async (response) => {
        if (!response.ok) throw new Error("Gagal memuat data database")
        return response.json()
      })
      .then((data) => {
        setMaterials(data.materials)
        setServices(data.services)
        setPackagings(data.packagings)
        setProducts(data.products)
        productsRef.current = data.products
      })
      .catch((error) => console.error("[store] load error", error))
      .finally(() => setReady(true))
  }, [])

  async function request<T>(method: string, body?: unknown): Promise<T> {
    const response = await fetch("/api/store", {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || "Operasi database gagal")
    return data
  }

  const maps = useMemo<MasterMaps>(
    () => ({
      materials: new Map(materials.map((m) => [m.id, m])),
      services: new Map(services.map((s) => [s.id, s])),
      packagings: new Map(packagings.map((p) => [p.id, p])),
    }),
    [materials, services, packagings],
  )

  const value: StoreContextValue = {
    materials,
    services,
    packagings,
    products,
    ready,
    maps,

    addMaterial: async (m) => {
      const created = await request<Material>("POST", { resource: "material", data: m })
      setMaterials((prev) => [created, ...prev])
    },
    updateMaterial: async (id, m) => {
      const current = materials.find((item) => item.id === id)
      const updated = await request<Material>("PATCH", { resource: "material", id, data: { ...current, ...m } })
      setMaterials((prev) => prev.map((item) => (item.id === id ? updated : item)))
    },
    removeMaterial: async (id) => {
      await request("DELETE", { resource: "material", id })
      setMaterials((prev) => prev.filter((item) => item.id !== id))
    },

    addService: async (s) => {
      const created = await request<Service>("POST", { resource: "service", data: s })
      setServices((prev) => [created, ...prev])
    },
    updateService: async (id, s) => {
      const current = services.find((item) => item.id === id)
      const updated = await request<Service>("PATCH", { resource: "service", id, data: { ...current, ...s } })
      setServices((prev) => prev.map((item) => (item.id === id ? updated : item)))
    },
    removeService: async (id) => {
      await request("DELETE", { resource: "service", id })
      setServices((prev) => prev.filter((item) => item.id !== id))
    },

    addPackaging: async (p) => {
      const created = await request<Packaging>("POST", { resource: "packaging", data: p })
      setPackagings((prev) => [created, ...prev])
    },
    updatePackaging: async (id, p) => {
      const current = packagings.find((item) => item.id === id)
      const updated = await request<Packaging>("PATCH", { resource: "packaging", id, data: { ...current, ...p } })
      setPackagings((prev) => prev.map((item) => (item.id === id ? updated : item)))
    },
    removePackaging: async (id) => {
      await request("DELETE", { resource: "packaging", id })
      setPackagings((prev) => prev.filter((item) => item.id !== id))
    },

    addProduct: async (p) => {
      const created = await request<Product>("POST", { resource: "product", data: p })
      productsRef.current = [created, ...productsRef.current]
      setProducts(productsRef.current)
      return created
    },
    updateProduct: async (id, p) => {
      const current = productsRef.current.find((item) => item.id === id)
      if (!current) return
      const next = { ...current, ...p }
      const version = (productVersions.current.get(id) ?? 0) + 1
      productVersions.current.set(id, version)
      productsRef.current = productsRef.current.map((item) => (item.id === id ? next : item))
      setProducts(productsRef.current)

      const existingTimer = productSaveTimers.current.get(id)
      if (existingTimer) clearTimeout(existingTimer)

      const timer = setTimeout(() => {
        productSaveTimers.current.delete(id)
        const previous = productQueues.current.get(id) ?? Promise.resolve()
        const operation = previous.catch(() => undefined).then(async () => {
          const latest = productsRef.current.find((item) => item.id === id)
          if (!latest) return
          const savedVersion = productVersions.current.get(id)
          const updated = await request<Product>("PATCH", { resource: "product", id, data: latest })
          if (productVersions.current.get(id) !== savedVersion) return
          const withPendingLines: Product = {
            ...updated,
            materials: [
              ...updated.materials,
              ...latest.materials.filter((line) => !line.isCustom && !line.refId),
            ],
            services: [
              ...updated.services,
              ...latest.services.filter((line) => !line.isCustom && !line.refId),
            ],
            packagings: [
              ...updated.packagings,
              ...latest.packagings.filter((line) => !line.isCustom && !line.refId),
            ],
          }
          productsRef.current = productsRef.current.map((item) => (item.id === id ? withPendingLines : item))
          setProducts(productsRef.current)
        })
        productQueues.current.set(id, operation)
        operation.catch((error) => console.error("[store] product save error", error)).finally(() => {
          if (productQueues.current.get(id) === operation) productQueues.current.delete(id)
        })
      }, 500)
      productSaveTimers.current.set(id, timer)
    },
    removeProduct: async (id) => {
      await request("DELETE", { resource: "product", id })
      setProducts((prev) => prev.filter((item) => item.id !== id))
    },
    getProduct: (id) => products.find((x) => x.id === id),
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error("useStore harus dipakai di dalam <StoreProvider>")
  return ctx
}
