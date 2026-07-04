import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  BedDouble,
  Users,
  CalendarCheck,
  UserRound,
  CheckCircle2,
  CheckCheck,
  DollarSign,
  Percent,
  CalendarPlus,
  UserCheck,
  CreditCard,
  BedSingle,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/context/AuthContext"
import { StatCard } from "@/components/ui/StatCard"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { PageHeader } from "@/components/ui/PageHeader"
import { formatCurrency } from "@/lib/utils"
import type { Booking } from "@/lib/types"

interface Stats {
  totalRooms: number
  occupiedRooms: number
  availableRooms: number
  totalGuests: number
  checkInsToday: number
  checkOutsToday: number
  monthlyRevenue: number
  occupancyRate: number
}

const EMPTY: Stats = {
  totalRooms: 0,
  occupiedRooms: 0,
  availableRooms: 0,
  totalGuests: 0,
  checkInsToday: 0,
  checkOutsToday: 0,
  monthlyRevenue: 0,
  occupancyRate: 0,
}

interface Activity {
  id: string
  label: string
  tag: "New" | "Update"
  text: string
  when: string
}

export default function Dashboard() {
  const { profile } = useAuth()
  const [stats, setStats] = useState<Stats>(EMPTY)
  const [activity, setActivity] = useState<Activity[]>([])

  useEffect(() => {
    loadStats()
  }, [])

  async function loadStats() {
    const today = new Date().toISOString().slice(0, 10)
    const monthStart = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1,
    ).toISOString()

    const [rooms, guests, bookings, payments] = await Promise.all([
      supabase.from("rooms").select("id,status"),
      supabase.from("guests").select("id"),
      supabase.from("bookings").select("*"),
      supabase.from("payments").select("amount,status,created_at"),
    ])

    const roomRows = rooms.data ?? []
    const bookingRows = (bookings.data ?? []) as Booking[]
    const paymentRows = payments.data ?? []

    const occupied = roomRows.filter((r) => r.status === "occupied").length
    const available = roomRows.filter((r) => r.status === "available").length

    const monthlyRevenue = paymentRows
      .filter((p) => p.status === "paid" && p.created_at >= monthStart)
      .reduce((sum, p) => sum + Number(p.amount), 0)

    setStats({
      totalRooms: roomRows.length,
      occupiedRooms: occupied,
      availableRooms: available,
      totalGuests: (guests.data ?? []).length,
      checkInsToday: bookingRows.filter(
        (b) => b.check_in_date === today && b.status !== "cancelled",
      ).length,
      checkOutsToday: bookingRows.filter((b) => b.check_out_date === today)
        .length,
      monthlyRevenue,
      occupancyRate:
        roomRows.length > 0 ? (occupied / roomRows.length) * 100 : 0,
    })

    // Build a light recent-activity feed from the latest bookings.
    const recent = bookingRows
      .slice()
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .slice(0, 4)
      .map<Activity>((b) => ({
        id: b.id,
        tag: b.status === "checked_out" ? "Update" : "New",
        label: b.status === "checked_out" ? "Update" : "New",
        text:
          b.status === "checked_out"
            ? "A booking was checked out"
            : "New booking created",
        when: new Date(b.created_at).toLocaleString(),
      }))
    setActivity(recent)
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Welcome to your hotel management system"
      />

      {/* Stat grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Rooms" value={stats.totalRooms} icon={BedDouble} accent="text-blue-600" />
        <StatCard title="Occupied Rooms" value={stats.occupiedRooms} icon={Users} accent="text-rose-500" />
        <StatCard title="Available Rooms" value={stats.availableRooms} icon={CalendarCheck} accent="text-green-600" />
        <StatCard title="Total Guests" value={stats.totalGuests} icon={UserRound} accent="text-purple-600" />
        <StatCard title="Today Check-ins" value={stats.checkInsToday} icon={CheckCircle2} accent="text-amber-500" />
        <StatCard title="Today Check-outs" value={stats.checkOutsToday} icon={CheckCheck} accent="text-blue-600" />
        <StatCard title="Monthly Revenue" value={formatCurrency(stats.monthlyRevenue)} icon={DollarSign} accent="text-green-600" />
        <StatCard title="Occupancy Rate" value={`${stats.occupancyRate.toFixed(1)}%`} icon={Percent} accent="text-purple-600" />
      </div>

      {/* Quick actions + recent activity */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <QuickAction
              to="/bookings"
              icon={CalendarPlus}
              title="New Booking"
              subtitle="Create a reservation"
            />
            <QuickAction
              to="/checkin"
              icon={UserCheck}
              title="Check-in Guest"
              subtitle="Process arrival"
              staffOnly={profile?.role === "guest"}
            />
            <QuickAction
              to="/rooms"
              icon={BedSingle}
              title="Manage Rooms"
              subtitle="Update availability"
              staffOnly={profile?.role === "guest"}
            />
            <QuickAction
              to="/billing"
              icon={CreditCard}
              title="Billing"
              subtitle="Record payments"
              staffOnly={profile?.role === "guest"}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest system updates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {activity.length === 0 && (
              <p className="text-sm text-slate-500">No recent activity yet.</p>
            )}
            {activity.map((a) => (
              <div key={a.id} className="flex items-start gap-3">
                <Badge variant={a.tag === "New" ? "blue" : "gray"}>
                  {a.label}
                </Badge>
                <div>
                  <p className="text-sm font-medium text-slate-900">{a.text}</p>
                  <p className="text-xs text-slate-500">{a.when}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function QuickAction({
  to,
  icon: Icon,
  title,
  subtitle,
  staffOnly,
}: {
  to: string
  icon: typeof CalendarPlus
  title: string
  subtitle: string
  staffOnly?: boolean
}) {
  if (staffOnly) return null
  return (
    <Link
      to={to}
      className="flex flex-col gap-1 rounded-lg border border-slate-200 p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
    >
      <Icon className="h-5 w-5 text-blue-600" />
      <p className="mt-1 font-semibold text-slate-900">{title}</p>
      <p className="text-sm text-slate-500">{subtitle}</p>
    </Link>
  )
}
