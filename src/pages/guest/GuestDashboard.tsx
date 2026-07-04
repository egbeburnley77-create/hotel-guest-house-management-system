import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  CalendarPlus,
  CalendarCheck,
  BedDouble,
  Clock,
  ArrowRight,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/context/AuthContext"
import { PageHeader } from "@/components/ui/PageHeader"
import { StatCard } from "@/components/ui/StatCard"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { formatCurrency, formatDate } from "@/lib/utils"
import type { Booking } from "@/lib/types"

export default function GuestDashboard() {
  const { profile } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [availableRooms, setAvailableRooms] = useState(0)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    const [b, r] = await Promise.all([
      supabase
        .from("bookings")
        .select("*, room:rooms(*)")
        .order("check_in_date", { ascending: false }),
      supabase.from("rooms").select("id").eq("status", "available"),
    ])
    setBookings((b.data as Booking[]) ?? [])
    setAvailableRooms((r.data ?? []).length)
  }

  const today = new Date().toISOString().slice(0, 10)
  const active = bookings.filter(
    (bk) => bk.status !== "cancelled" && bk.status !== "checked_out",
  )
  const upcoming = active.filter((bk) => bk.check_in_date >= today)
  const firstName = (profile?.name || "Guest").split(" ")[0]

  return (
    <div>
      <PageHeader
        title={`Welcome, ${firstName}`}
        subtitle="Manage your stays and reservations"
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          title="Active Bookings"
          value={active.length}
          icon={CalendarCheck}
          accent="text-blue-600"
        />
        <StatCard
          title="Upcoming Stays"
          value={upcoming.length}
          icon={Clock}
          accent="text-amber-500"
        />
        <StatCard
          title="Rooms Available"
          value={availableRooms}
          icon={BedDouble}
          accent="text-green-600"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Book a room CTA */}
        <Card>
          <CardHeader>
            <CardTitle>Plan Your Stay</CardTitle>
            <CardDescription>Find and reserve a room</CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              to="/book"
              className="flex items-center justify-between rounded-lg border border-slate-200 p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                  <CalendarPlus className="h-5 w-5 text-blue-600" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">Book a Room</p>
                  <p className="text-sm text-slate-500">
                    {availableRooms} room{availableRooms === 1 ? "" : "s"}{" "}
                    available now
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-400" />
            </Link>
          </CardContent>
        </Card>

        {/* Recent bookings preview */}
        <Card>
          <CardHeader>
            <CardTitle>Your Recent Bookings</CardTitle>
            <CardDescription>Latest reservations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookings.length === 0 && (
              <p className="text-sm text-slate-500">
                No bookings yet.{" "}
                <Link to="/book" className="font-medium text-blue-600">
                  Book your first room
                </Link>
              </p>
            )}
            {bookings.slice(0, 3).map((bk) => (
              <div
                key={bk.id}
                className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Room {bk.room?.room_number ?? "-"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(bk.check_in_date)} →{" "}
                    {formatDate(bk.check_out_date)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-900">
                    {formatCurrency(bk.total_amount)}
                  </span>
                  <Badge
                    variant={
                      bk.status === "confirmed"
                        ? "blue"
                        : bk.status === "checked_in"
                          ? "green"
                          : bk.status === "cancelled"
                            ? "red"
                            : "gray"
                    }
                  >
                    {bk.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            ))}
            {bookings.length > 0 && (
              <Link
                to="/my-bookings"
                className="inline-flex items-center gap-1 pt-1 text-sm font-medium text-blue-600"
              >
                View all bookings <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
