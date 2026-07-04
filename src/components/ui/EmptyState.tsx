import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  bordered?: boolean
  children?: ReactNode
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  bordered = false,
  children,
}: EmptyStateProps) {
  return (
    <div
      className={
        bordered
          ? "flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-center"
          : "flex flex-col items-center justify-center py-20 text-center"
      }
    >
      <Icon className="h-12 w-12 text-slate-300" strokeWidth={1.5} />
      <h3 className="mt-4 text-xl font-semibold text-slate-900">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      )}
      {children}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
