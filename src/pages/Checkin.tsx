import { useEffect, useMemo, useState } from "react"
import { Search, UserCheck, LogIn, LogOut } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { PageHeader } from "@/components/ui/PageHeader"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { EmptyState } from "@/components/ui/EmptyState"
import { formatDate } from "@/lib/utils"
import type { Booking } from "@/lib/types"

type Filter = "confirmed" | "checked_in" | "all"

export default function Checkin() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("confirmed")

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from("bookings")
      .select("*, guest:guests(*), room:rooms(*)")
      .order("check_in_date")
    setBookings((data as Booking[]) ?? [])
    setLoading(false)
  }

  async function setStatus(booking: Booking, status: Booking["status"]) {
    // The DB sync_room_status trigger updates the room's availability
    // automatically from this booking's status change.
    await supabase.from("bookings").update({ status }).eq("id", booking.id)
    load()
  }

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const matchesFilter = filter === "all" ? true : b.status === filter
      const q = query.toLowerCase()
      const matchesQuery =
        !q ||
        b.guest?.name?.toLowerCase().includes(q) ||
        b.room?.room_number?.toLowerCase().includes(q)
      return matchesFilter && matchesQuery
    })
  }, [bookings, filter, query])

  return (
    <div>
      <PageHeader
        title="Check-In / Check-Out"
        subtitle="Manage guest arrivals and departures"
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search by guest name or room number..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          className="sm:w-48"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
        >
          <option value="confirmed">Confirmed</option>
          <option value="checked_in">Checked In</option>
          <option value="all">All</option>
        </Select>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No bookings found"
          description="Try adjusting your search criteria"
          bordered
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <Card key={b.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5">
              <div>
                <p className="font-semibold text-slate-900">
                  {b.guest?.name ?? "Guest"}
                </p>
                <p className="text-sm text-slate-500">
                  Room {b.room?.room_number ?? "-"} ·{" "}
                  {formatDate(b.check_in_date)} → {formatDate(b.check_out_date)}
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto border-t border-slate-100 pt-3 sm:border-0 sm:pt-0">
                <Badge
                  variant={b.status === "checked_in" ? "green" : "blue"}
                >
                  {b.status.replace("_", " ")}
                </Badge>
                {b.status === "confirmed" && (
                  <Button
                    size="sm"
                    onClick={() => setStatus(b, "checked_in")}
                  >
                    <LogIn className="h-4 w-4" /> Check In
                  </Button>
                )}
                {b.status === "checked_in" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setStatus(b, "checked_out")}
                  >
                    <LogOut className="h-4 w-4" /> Check Out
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
