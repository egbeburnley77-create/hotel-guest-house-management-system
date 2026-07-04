import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

type Variant =
  | "default"
  | "blue"
  | "green"
  | "gray"
  | "red"
  | "amber"
  | "purple"

const variants: Record<Variant, string> = {
  default: "bg-slate-100 text-slate-800",
  blue: "bg-blue-100 text-blue-800",
  green: "bg-green-100 text-green-800",
  gray: "bg-gray-100 text-gray-800",
  red: "bg-red-100 text-red-800",
  amber: "bg-amber-100 text-amber-800",
  purple: "bg-purple-100 text-purple-800",
}

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
