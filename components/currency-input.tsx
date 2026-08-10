"use client"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export function CurrencyInput({
  value,
  onChange,
  className,
  id,
  placeholder,
}: {
  value: number
  onChange: (v: number) => void
  className?: string
  id?: string
  placeholder?: string
}) {
  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        Rp
      </span>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        step={100}
        placeholder={placeholder}
        value={Number.isFinite(value) && value !== 0 ? value : value === 0 ? "0" : ""}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        className="pl-9 font-mono tabular-nums"
      />
    </div>
  )
}
