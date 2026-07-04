import { useEffect, useState, type FormEvent } from "react"
import { DollarSign, Clock, Receipt, Plus } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { PageHeader } from "@/components/ui/PageHeader"
import { StatCard } from "@/components/ui/StatCard"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { Label, Input } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { EmptyState } from "@/components/ui/EmptyState"
import { formatCurrency, formatDate } from "@/lib/utils"
import type {
  Booking,
  Payment,
  PaymentMethod,
  PaymentStatus,
} from "@/lib/types"

const statusVariant: Record<PaymentStatus, "green" | "amber" | "gray"> = {
  paid: "green",
  pending: "amber",
  refunded: "gray",
}

export default function Billing() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    booking_id: "",
    amount: "",
    method: "cash" as PaymentMethod,
    status: "paid" as PaymentStatus,
  })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const [p, b] = await Promise.all([
      supabase
        .from("payments")
        .select("*, booking:bookings(*, guest:guests(*), room:rooms(*))")
        .order("created_at", { ascending: false }),
      supabase
        .from("bookings")
        .select("*, guest:guests(*), room:rooms(*)")
        .order("created_at", { ascending: false }),
    ])
    setPayments((p.data as Payment[]) ?? [])
    setBookings((b.data as Booking[]) ?? [])
    setLoading(false)
  }

  const totalRevenue = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0)
  const pendingAmount = payments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + Number(p.amount), 0)
  const unpaidBookings = bookings.filter(
    (b) => !payments.some((p) => p.booking_id === b.id && p.status === "paid"),
  ).length

  function openCreate() {
    setForm({ booking_id: "", amount: "", method: "cash", status: "paid" })
    setOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    await supabase.from("payments").insert({
      booking_id: form.booking_id,
      amount: Number(form.amount) || 0,
      method: form.method,
      status: form.status,
    })
    setOpen(false)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Billing & Payments"
        subtitle="Manage payments and financial records"
        action={
          <Button onClick={openCreate} disabled={bookings.length === 0}>
            <Plus className="h-4 w-4" /> Record Payment
          </Button>
        }
      />

      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          subtitle="From completed payments"
          icon={DollarSign}
          accent="text-green-600"
          valueClassName="text-green-600"
        />
        <StatCard
          title="Pending Payments"
          value={formatCurrency(pendingAmount)}
          subtitle={`${unpaidBookings} unpaid bookings`}
          icon={Clock}
          accent="text-amber-500"
          valueClassName="text-amber-500"
        />
        <StatCard
          title="Total Transactions"
          value={payments.length}
          subtitle="Payment transactions"
          icon={Receipt}
          accent="text-blue-600"
        />
      </div>

      <h2 className="mb-4 text-2xl font-bold text-slate-900">Payment History</h2>

      {loading ? (
        <p className="text-slate-500">Loading...</p>
      ) : payments.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No payments recorded"
          description="Payment history will appear here once you start recording payments"
          bordered
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-500">
                <th className="px-5 py-3 font-medium">Guest</th>
                <th className="px-5 py-3 font-medium">Room</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Method</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-3 font-medium text-slate-900">
                    {p.booking?.guest?.name ?? "-"}
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {p.booking?.room?.room_number ?? "-"}
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {formatDate(p.created_at)}
                  </td>
                  <td className="px-5 py-3 capitalize text-slate-600">
                    {p.method}
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={statusVariant[p.status]}>{p.status}</Badge>
                  </td>
                  <td className="px-5 py-3 text-right font-bold text-slate-900">
                    {formatCurrency(Number(p.amount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Payment"
        description="Log a payment against a booking"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Booking</Label>
            <Select
              value={form.booking_id}
              onChange={(e) => {
                const booking = bookings.find((b) => b.id === e.target.value)
                setForm({
                  ...form,
                  booking_id: e.target.value,
                  amount: booking ? String(booking.total_amount) : form.amount,
                })
              }}
              required
            >
              <option value="">Select a booking</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.guest?.name ?? "Guest"} · Room{" "}
                  {b.room?.room_number ?? "-"} ·{" "}
                  {formatCurrency(b.total_amount)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Method</Label>
              <Select
                value={form.method}
                onChange={(e) =>
                  setForm({ ...form, method: e.target.value as PaymentMethod })
                }
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="mobile">Mobile</option>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as PaymentStatus })
                }
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Record Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
