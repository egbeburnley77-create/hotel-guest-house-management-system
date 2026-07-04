import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { CalendarPlus, Calendar } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/context/AuthContext"
import { PageHeader } from "@/components/ui/PageHeader"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { EmptyState } from "@/components/ui/EmptyState"
import { formatCurrency, formatDate, nightsBetween } from "@/lib/utils"
import type { Booking, BookingStatus } from "@/lib/types"

const statusVariant: Record<BookingStatus, "blue" | "green" | "gray" | "red"> = {
  confirmed: "blue",
  checked_in: "green",
  checked_out: "gray",
  cancelled: "red",
}

export default function MyBookings() {
  const { profile } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    if (!profile) return
    setLoading(true)
    // RLS restricts these rows to the current guest's own bookings.
    const { data } = await supabase
      .from("bookings")
      .select("*, room:rooms(*)")
      .order("check_in_date", { ascending: false })
    setBookings((data as Booking[]) ?? [])
    setLoading(false)
  }

  async function cancelBooking(id: string) {
    if (!confirm("Cancel this booking?")) return
    await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id)
    load()
  }

  return (
    <div>
      <PageHeader
        title="My Bookings"
        subtitle="View and manage your reservations"
        action={
          bookings.length > 0 && (
            <Link to="/book">
              <Button>
                <CalendarPlus className="h-4 w-4" /> Book a Room
              </Button>
            </Link>
          )
        }
      />

      {loading ? (
        <p className="text-slate-500">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description="You haven't made any reservations"
          action={
            <Link to="/book">
              <Button>
                <CalendarPlus className="h-4 w-4" /> Book Your First Room
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Card key={b.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5">
              <div>
                <p className="font-semibold text-slate-900">
                  Room {b.room?.room_number ?? "-"}
                  {b.room?.type ? ` · ${b.room.type}` : ""}
                </p>
                <p className="text-sm text-slate-500">
                  {formatDate(b.check_in_date)} → {formatDate(b.check_out_date)}{" "}
                  · {nightsBetween(b.check_in_date, b.check_out_date)} night(s)
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t border-slate-100 pt-3 sm:border-0 sm:pt-0">
                <span className="font-bold text-slate-900">
                  {formatCurrency(b.total_amount)}
                </span>
                <Badge variant={statusVariant[b.status]}>
                  {b.status.replace("_", " ")}
                </Badge>
                {b.status === "confirmed" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => cancelBooking(b.id)}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
