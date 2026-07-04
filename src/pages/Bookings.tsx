import { useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Plus, Calendar } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/context/AuthContext"
import { PageHeader } from "@/components/ui/PageHeader"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { EmptyState } from "@/components/ui/EmptyState"
import { Modal } from "@/components/ui/Modal"
import { Label } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { Input } from "@/components/ui/Input"
import { formatCurrency, formatDate, nightsBetween } from "@/lib/utils"
import type { Booking, BookingStatus, Guest, Room } from "@/lib/types"

const statusVariant: Record<
  BookingStatus,
  "blue" | "green" | "gray" | "red"
> = {
  confirmed: "blue",
  checked_in: "green",
  checked_out: "gray",
  cancelled: "red",
}

export default function Bookings() {
  const { profile } = useAuth()
  const isStaff = profile?.role !== "guest"
  const [bookings, setBookings] = useState<Booking[]>([])
  const [guests, setGuests] = useState<Guest[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)

  const [form, setForm] = useState({
    guest_id: "",
    room_id: "",
    check_in_date: "",
    check_out_date: "",
  })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const [b, g, r] = await Promise.all([
      supabase
        .from("bookings")
        .select("*, guest:guests(*), room:rooms(*)")
        .order("created_at", { ascending: false }),
      supabase.from("guests").select("*").order("name"),
      supabase.from("rooms").select("*").order("room_number"),
    ])
    setBookings((b.data as Booking[]) ?? [])
    setGuests((g.data as Guest[]) ?? [])
    setRooms((r.data as Room[]) ?? [])
    setLoading(false)
  }

  const selectedRoom = rooms.find((r) => r.id === form.room_id)
  const nights =
    form.check_in_date && form.check_out_date
      ? nightsBetween(form.check_in_date, form.check_out_date)
      : 0
  const total = selectedRoom ? selectedRoom.price * nights : 0

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    await supabase.from("bookings").insert({
      guest_id: form.guest_id,
      room_id: form.room_id,
      check_in_date: form.check_in_date,
      check_out_date: form.check_out_date,
      status: "confirmed",
      total_amount: total,
    })
    setForm({ guest_id: "", room_id: "", check_in_date: "", check_out_date: "" })
    setOpen(false)
    load()
  }

  const noGuests = guests.length === 0

  return (
    <div>
      <PageHeader
        title="Booking Management"
        subtitle="Manage reservations and check-ins"
        action={
          isStaff && (
            <Button onClick={() => setOpen(true)} disabled={noGuests}>
              <Plus className="h-4 w-4" /> New Booking
            </Button>
          )
        }
      />

      {isStaff && noGuests && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="font-bold">Note:</span> You need to add guests before
          creating bookings.{" "}
          <Link to="/guests" className="font-medium underline">
            Add guests first
          </Link>
        </div>
      )}

      {loading ? (
        <p className="text-slate-500">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description={
            isStaff
              ? "Start by creating your first booking"
              : "Your reservations will appear here"
          }
        >
          {isStaff && (
            <p className="mt-2 text-xs text-slate-400">
              Add guests and rooms first to create bookings
            </p>
          )}
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Card key={b.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5">
              <div>
                <p className="font-semibold text-slate-900">
                  {b.guest?.name ?? "Guest"} · Room{" "}
                  {b.room?.room_number ?? "-"}
                </p>
                <p className="text-sm text-slate-500">
                  {formatDate(b.check_in_date)} → {formatDate(b.check_out_date)}
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t border-slate-100 pt-3 sm:border-0 sm:pt-0">
                <span className="font-bold text-slate-900">
                  {formatCurrency(b.total_amount)}
                </span>
                <Badge variant={statusVariant[b.status]}>
                  {b.status.replace("_", " ")}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Booking"
        description="Create a reservation for a guest"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Guest</Label>
            <Select
              value={form.guest_id}
              onChange={(e) => setForm({ ...form, guest_id: e.target.value })}
              required
            >
              <option value="">Select a guest</option>
              {guests.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Room</Label>
            <Select
              value={form.room_id}
              onChange={(e) => setForm({ ...form, room_id: e.target.value })}
              required
            >
              <option value="">Select a room</option>
              {rooms
                .filter((r) => r.status === "available")
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.room_number} · {r.type} ·{" "}
                    {formatCurrency(r.price)}/night
                  </option>
                ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Check-in</Label>
              <Input
                type="date"
                value={form.check_in_date}
                onChange={(e) =>
                  setForm({ ...form, check_in_date: e.target.value })
                }
                required
              />
            </div>
            <div>
              <Label>Check-out</Label>
              <Input
                type="date"
                value={form.check_out_date}
                onChange={(e) =>
                  setForm({ ...form, check_out_date: e.target.value })
                }
                required
              />
            </div>
          </div>
          {total > 0 && (
            <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm">
              <span className="text-slate-500">
                {nights} night{nights > 1 ? "s" : ""} ×{" "}
                {formatCurrency(selectedRoom?.price ?? 0)}
              </span>
              <span className="float-right font-bold text-slate-900">
                {formatCurrency(total)}
              </span>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Create Booking</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
