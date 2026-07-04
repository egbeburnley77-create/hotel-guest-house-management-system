import { useEffect, useMemo, useState } from "react"
import { DollarSign, Calendar, BedDouble, TrendingUp, Download } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { PageHeader } from "@/components/ui/PageHeader"
import { StatCard } from "@/components/ui/StatCard"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Select } from "@/components/ui/Select"
import { formatCurrency } from "@/lib/utils"
import type { Booking, Payment, Room } from "@/lib/types"

export default function Reports() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [period, setPeriod] = useState("month")

  useEffect(() => {
    load()
  }, [])

  async function load() {
    const [b, p, r] = await Promise.all([
      supabase.from("bookings").select("*"),
      supabase.from("payments").select("*"),
      supabase.from("rooms").select("*"),
    ])
    setBookings((b.data as Booking[]) ?? [])
    setPayments((p.data as Payment[]) ?? [])
    setRooms((r.data as Room[]) ?? [])
  }

  const totalRevenue = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0)
  const completed = bookings.filter((b) => b.status === "checked_out").length
  const cancelled = bookings.filter((b) => b.status === "cancelled").length
  const occupied = rooms.filter((r) => r.status === "occupied").length
  const occupancyRate = rooms.length > 0 ? (occupied / rooms.length) * 100 : 0
  const avgBookingValue =
    bookings.length > 0
      ? bookings.reduce((s, b) => s + Number(b.total_amount), 0) /
        bookings.length
      : 0

  // Revenue trend for the last 6 months.
  const monthly = useMemo(() => {
    const out: { label: string; value: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
      const value = payments
        .filter((p) => {
          const pd = new Date(p.created_at)
          return (
            p.status === "paid" &&
            pd.getMonth() === d.getMonth() &&
            pd.getFullYear() === d.getFullYear()
          )
        })
        .reduce((s, p) => s + Number(p.amount), 0)
      out.push({ label, value })
    }
    return out
  }, [payments])
  const maxMonthly = Math.max(...monthly.map((m) => m.value), 1)

  const roomTypes = useMemo(() => {
    const counts: Record<string, number> = {}
    rooms.forEach((r) => {
      counts[r.type] = (counts[r.type] || 0) + 1
    })
    return Object.entries(counts)
  }, [rooms])

  function exportReport() {
    const rows = [
      ["Metric", "Value"],
      ["Total Revenue", totalRevenue.toFixed(2)],
      ["Total Bookings", String(bookings.length)],
      ["Completed", String(completed)],
      ["Cancelled", String(cancelled)],
      ["Occupancy Rate", `${occupancyRate.toFixed(1)}%`],
      ["Avg Booking Value", avgBookingValue.toFixed(2)],
    ]
    const csv = rows.map((r) => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "hghms-report.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Business insights and performance metrics"
        action={
          <>
            <Select
              className="w-40"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </Select>
            <Button variant="outline" onClick={exportReport}>
              <Download className="h-4 w-4" /> Export Report
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          subtitle="This month"
          icon={DollarSign}
          accent="text-green-600"
          valueClassName="text-green-600"
        />
        <StatCard
          title="Total Bookings"
          value={bookings.length}
          subtitle={`${completed} completed, ${cancelled} cancelled`}
          icon={Calendar}
          accent="text-blue-600"
        />
        <StatCard
          title="Occupancy Rate"
          value={`${occupancyRate.toFixed(1)}%`}
          subtitle="Current occupancy"
          icon={BedDouble}
          accent="text-purple-600"
          valueClassName="text-purple-600"
        />
        <StatCard
          title="Avg. Booking Value"
          value={formatCurrency(avgBookingValue)}
          subtitle="Per booking"
          icon={TrendingUp}
          accent="text-orange-500"
          valueClassName="text-orange-500"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>Monthly revenue for the last 6 months</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {monthly.map((m) => (
              <div key={m.label} className="flex items-center gap-4">
                <span className="w-20 shrink-0 text-sm text-slate-700">
                  {m.label}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${(m.value / maxMonthly) * 100}%` }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right text-sm font-semibold text-green-600">
                  {formatCurrency(m.value)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Room Type Distribution</CardTitle>
            <CardDescription>Breakdown of room types in your property</CardDescription>
          </CardHeader>
          <CardContent>
            {roomTypes.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No rooms to analyze yet
              </p>
            ) : (
              <div className="space-y-3">
                {roomTypes.map(([type, count]) => (
                  <div key={type} className="flex items-center gap-4">
                    <span className="w-20 shrink-0 text-sm text-slate-700">
                      {type}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-purple-500"
                        style={{
                          width: `${(count / rooms.length) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right text-sm font-semibold text-slate-700">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
