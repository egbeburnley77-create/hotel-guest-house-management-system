import type { LucideIcon } from "lucide-react"
import { Card } from "./Card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  /** tailwind text-color class for the icon, e.g. "text-green-600" */
  accent?: string
  /** tailwind text-color class for the value; defaults to near-black */
  valueClassName?: string
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "text-slate-400",
  valueClassName = "text-slate-900",
}: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <Icon className={cn("h-4 w-4", accent)} />
      </div>
      <p className={cn("mt-3 text-3xl font-bold tracking-tight", valueClassName)}>
        {value}
      </p>
      {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
    </Card>
  )
}
