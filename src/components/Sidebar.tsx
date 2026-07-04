import { NavLink, useNavigate } from "react-router-dom"
import {
  Hotel,
  LayoutDashboard,
  BedDouble,
  Users,
  Calendar,
  CalendarPlus,
  UserCheck,
  ClipboardList,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  X,
  type LucideIcon,
} from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import type { UserRole } from "@/lib/types"
import { cn, initials } from "@/lib/utils"

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  roles: UserRole[]
}

const ALL: UserRole[] = ["admin", "receptionist", "guest"]
const STAFF: UserRole[] = ["admin", "receptionist"]
const GUEST: UserRole[] = ["guest"]

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard, roles: ALL },
  // Guest portal
  { label: "Book a Room", to: "/book", icon: CalendarPlus, roles: GUEST },
  { label: "My Bookings", to: "/my-bookings", icon: Calendar, roles: GUEST },
  // Staff
  { label: "Rooms", to: "/rooms", icon: BedDouble, roles: STAFF },
  { label: "Guests", to: "/guests", icon: Users, roles: STAFF },
  { label: "Bookings", to: "/bookings", icon: Calendar, roles: STAFF },
  { label: "Check-In/Out", to: "/checkin", icon: UserCheck, roles: STAFF },
  { label: "Services", to: "/services", icon: ClipboardList, roles: STAFF },
  { label: "Billing", to: "/billing", icon: CreditCard, roles: STAFF },
  { label: "Reports", to: "/reports", icon: BarChart3, roles: ["admin"] },
  { label: "Settings", to: "/settings", icon: Settings, roles: ["admin"] },
]

const roleLabel: Record<UserRole, string> = {
  admin: "Admin",
  receptionist: "Receptionist",
  guest: "Guest",
}

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const role = profile?.role ?? "guest"
  const items = NAV.filter((n) => n.roles.includes(role))

  async function handleLogout() {
    await signOut()
    navigate("/login")
    if (onClose) onClose()
  }

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white shadow-lg md:shadow-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
            <Hotel className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <p className="text-lg font-bold leading-tight text-slate-900">
              Hotel Manager
            </p>
            <p className="text-xs text-slate-500">LMUI System</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* User card */}
      <div className="px-4">
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-slate-900">
              {profile?.name || "User"}
            </p>
            <span className="shrink-0 text-xs font-bold text-slate-900">
              {roleLabel[role]}
            </span>
          </div>
          <p className="truncate text-xs text-slate-500">{profile?.email}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-4 scrollbar-thin">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-700 hover:bg-slate-50",
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    "h-5 w-5",
                    isActive ? "text-blue-600" : "text-slate-500",
                  )}
                />
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="border-t border-slate-100 p-4">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {initials(profile?.name || "U")}
          </span>
          <LogOut className="h-4 w-4 text-slate-500" />
          Logout
        </button>
      </div>
    </aside>
  )
}
