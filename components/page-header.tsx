import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export function PageHeader({
  title,
  description,
  backHref,
  action,
  children,
}: {
  title: string
  description?: string
  backHref?: string
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="mb-6 space-y-3">
      {backHref && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Kembali
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
          {description && (
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
              {description}
            </p>
          )}
        </div>
        {(action || children) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {action}
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
