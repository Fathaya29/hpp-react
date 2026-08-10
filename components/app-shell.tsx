"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  LayoutDashboard,
  Shirt,
  Scissors,
  Package,
  Boxes,
  Ruler,
  Menu,
  X,
  Calculator,
} from "lucide-react"

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/produk", label: "Produk & Kalkulator", icon: Shirt },
  { section: "Data Master" },
  { href: "/master/bahan", label: "Bahan Baku", icon: Ruler },
  { href: "/master/jasa", label: "Vendor / Jasa", icon: Scissors },
  { href: "/master/packaging", label: "Packaging", icon: Package },
] as const

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(href + "/")
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((item, i) => {
        if ("section" in item) {
          return (
            <div
              key={`sec-${i}`}
              className="mt-5 mb-1 px-3 text-[0.68rem] font-semibold uppercase tracking-wider text-sidebar-foreground/45"
            >
              {item.section}
            </div>
          )
        }
        const Icon = item.icon
        const active = isActive(pathname, item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-1">
      <div className="flex size-9 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
        <Calculator className="size-5" />
      </div>
      <div className="leading-tight">
        <div className="font-semibold text-sidebar-foreground">HPP Studio</div>
        <div className="text-[0.7rem] text-sidebar-foreground/50">Costing & Pricing</div>
      </div>
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <div className="flex min-h-svh">
      {/* Sidebar desktop */}
      <aside className="hidden w-64 shrink-0 flex-col gap-2 bg-sidebar p-4 lg:flex">
        <div className="py-2">
          <Brand />
        </div>
        <NavLinks pathname={pathname} />
        <div className="mt-auto rounded-md bg-sidebar-accent/60 p-3 text-xs text-sidebar-foreground/60">
          <p className="flex items-center gap-1.5 font-medium text-sidebar-foreground/80">
            <Boxes className="size-3.5" /> Mode Demo
          </p>
          <p className="mt-1 leading-relaxed">
            Data tersimpan di sesi browser. Hubungkan Supabase + Prisma untuk penyimpanan permanen.
          </p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b bg-card px-4 py-3 lg:hidden">
          <Brand />
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Buka menu">
            <Menu className="size-5" />
          </Button>
        </header>

        {/* Mobile drawer */}
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-foreground/40"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <div className="absolute inset-y-0 left-0 flex w-72 flex-col gap-2 bg-sidebar p-4">
              <div className="flex items-center justify-between py-2">
                <Brand />
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-sidebar-foreground hover:bg-sidebar-accent"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup menu"
                >
                  <X className="size-5" />
                </Button>
              </div>
              <NavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
