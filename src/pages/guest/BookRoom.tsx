import { useEffect, useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { BedDouble, Calendar, Ban } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/context/AuthContext"
import { ensureGuestRecord } from "@/lib/guest"
import { PageHeader } from "@/components/ui/PageHeader"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { EmptyState } from "@/components/ui/EmptyState"
import { Modal } from "@/components/ui/Modal"
import { Input, Label } from "@/components/ui/Input"
import { CardPayment, type PayStatus } from "@/components/CardPayment"
import { formatCurrency, nightsBetween, cn } from "@/lib/utils"
import type { Room, RoomStatus } from "@/lib/types"

const statusMeta: Record<
  RoomStatus,
  { label: string; variant: "green" | "red" | "amber" }
> = {
  available: { label: "Available", variant: "green" },
  occupied: { label: "Occupied", variant: "red" },
  maintenance: { label: "Unavailable", variant: "amber" },
}

export default function BookRoom() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Room | null>(null)
  const [dates, setDates] = useState({ check_in: "", check_out: "" })
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<"details" | "payment">("details")
  const [payStatus, setPayStatus] = useState<PayStatus>("idle")

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    // Show every room; availability is conveyed per-card. Available rooms are
    // listed first, then by price.
    const { data } = await supabase.from("rooms").select("*").order("price")
    const all = (data as Room[]) ?? []
    all.sort((a, b) => {
      const aAvail = a.status === "available" ? 0 : 1
      const bAvail = b.status === "available" ? 0 : 1
      return aAvail - bAvail || a.price - b.price
    })
    setRooms(all)
    setLoading(false)
  }

  const nights =
    dates.check_in && dates.check_out
      ? nightsBetween(dates.check_in, dates.check_out)
      : 0
  const total = selected ? selected.price * nights : 0

  function openBooking(room: Room) {
    setSelected(room)
    setDates({ check_in: "", check_out: "" })
    setError(null)
    setStep("details")
    setPayStatus("idle")
  }

  function closeBooking() {
    if (payStatus === "processing") return // don't interrupt a "charge"
    setSelected(null)
  }

  // Step 1 → 2: validate the stay, then move to the payment step.
  function goToPayment(e: FormEvent) {
    e.preventDefault()
    if (!selected) return
    if (nights <= 0) {
      setError("Check-out must be after check-in.")
      return
    }
    setError(null)
    setStep("payment")
  }

  // Step 2: simulate the card charge, then persist the booking + payment.
  async function handlePay() {
    if (!profile || !selected) return
    setPayStatus("processing")
    setError(null)

    // Simulated gateway latency (runs alongside the real DB work).
    const minDelay = new Promise((r) => setTimeout(r, 1900))

    const { guest, error: guestErr } = await ensureGuestRecord(profile)
    if (guestErr || !guest) {
      setPayStatus("idle")
      setError(guestErr ?? "Could not create your guest profile.")
      return
    }

    const { data: booking, error: bookingErr } = await supabase
      .from("bookings")
      .insert({
        guest_id: guest.id,
        room_id: selected.id,
        check_in_date: dates.check_in,
        check_out_date: dates.check_out,
        status: "confirmed",
        total_amount: total,
      })
      .select()
      .single()

    if (bookingErr || !booking) {
      setPayStatus("idle")
      setError(
        bookingErr && /already booked/i.test(bookingErr.message)
          ? "Sorry, this room was just booked by someone else."
          : (bookingErr?.message ?? "Could not create the booking."),
      )
      load()
      return
    }

    // Record the (simulated) card payment as paid. Best-effort: the booking
    // still succeeds even if the payment row is blocked by RLS.
    await supabase.from("payments").insert({
      booking_id: (booking as { id: string }).id,
      amount: total,
      method: "card",
      status: "paid",
    })

    await minDelay
    setPayStatus("success")
    setTimeout(() => {
      setSelected(null)
      navigate("/my-bookings")
    }, 1600)
  }

  return (
    <div>
      <PageHeader
        title="Book a Room"
        subtitle="Browse our rooms and reserve your stay"
      />

      {loading ? (
        <p className="text-slate-500">Loading rooms...</p>
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No rooms yet"
          description="Rooms will appear here once the hotel adds them."
          bordered
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => {
            const isAvailable = room.status === "available"
            const meta = statusMeta[room.status]
            return (
            <Card
              key={room.id}
              className={cn(
                "flex flex-col overflow-hidden",
                !isAvailable && "opacity-75",
              )}
            >
              <div className="relative h-48 w-full bg-slate-100">
                {room.image_urls?.length > 0 ? (
                  <img
                    src={room.image_urls[0]}
                    alt={`Room ${room.room_number}`}
                    className={cn(
                      "h-full w-full object-cover",
                      !isAvailable && "grayscale",
                    )}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <BedDouble className="h-10 w-10 text-slate-300" />
                  </div>
                )}
                {!isAvailable && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/30">
                    <span className="rounded-md bg-slate-900/80 px-3 py-1 text-sm font-semibold uppercase tracking-wide text-white">
                      {meta.label}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-lg font-bold text-slate-900">
                      Room {room.room_number}
                    </p>
                    <p className="text-sm text-slate-500">{room.type}</p>
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>
                {room.description && (
                  <p className="mt-3 flex-1 text-sm text-slate-500">
                    {room.description}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xl font-bold text-slate-900">
                    {formatCurrency(room.price)}
                    <span className="text-sm font-normal text-slate-500">
                      {" "}
                      / night
                    </span>
                  </p>
                  {isAvailable ? (
                    <Button size="sm" onClick={() => openBooking(room)}>
                      <Calendar className="h-4 w-4" /> Book
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" disabled>
                      <Ban className="h-4 w-4" /> Unavailable
                    </Button>
                  )}
                </div>
              </div>
            </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={closeBooking}
        title={
          step === "payment"
            ? "Payment"
            : selected
              ? `Book Room ${selected.room_number}`
              : "Book Room"
        }
        description={
          step === "payment"
            ? "Enter your card details to confirm"
            : selected
              ? `${selected.type} · ${formatCurrency(selected.price)} / night`
              : undefined
        }
      >
        {step === "payment" ? (
          <CardPayment
            amount={total}
            status={payStatus}
            error={error}
            onSubmit={handlePay}
            onBack={() => {
              setStep("details")
              setError(null)
            }}
          />
        ) : (
          <form onSubmit={goToPayment} className="space-y-4">
            {selected && selected.image_urls?.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
                {selected.image_urls.map((url) => (
                  <img
                    key={url}
                    src={url}
                    alt={`Room ${selected.room_number}`}
                    className="h-28 w-40 shrink-0 rounded-lg object-cover"
                  />
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Check-in</Label>
                <Input
                  type="date"
                  value={dates.check_in}
                  onChange={(e) =>
                    setDates({ ...dates, check_in: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <Label>Check-out</Label>
                <Input
                  type="date"
                  value={dates.check_out}
                  onChange={(e) =>
                    setDates({ ...dates, check_out: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            {total > 0 && (
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm">
                <span className="text-slate-500">
                  {nights} night{nights > 1 ? "s" : ""} ×{" "}
                  {formatCurrency(selected?.price ?? 0)}
                </span>
                <span className="float-right font-bold text-slate-900">
                  {formatCurrency(total)}
                </span>
              </div>
            )}

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeBooking}>
                Cancel
              </Button>
              <Button type="submit" disabled={nights <= 0}>
                Proceed to Payment
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
