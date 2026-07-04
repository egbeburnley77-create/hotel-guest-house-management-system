import { useMemo, useState, type FormEvent } from "react"
import { CreditCard, Lock, CheckCircle2, Loader2, ChevronLeft } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Input, Label } from "@/components/ui/Input"
import { formatCurrency } from "@/lib/utils"

export type PayStatus = "idle" | "processing" | "success"

interface CardPaymentProps {
  amount: number
  status: PayStatus
  error: string | null
  onSubmit: () => void
  onBack: () => void
}

function brandOf(number: string): string {
  if (/^4/.test(number)) return "VISA"
  if (/^5[1-5]/.test(number)) return "Mastercard"
  if (/^3[47]/.test(number)) return "AMEX"
  return "CARD"
}

export function CardPayment({
  amount,
  status,
  error,
  onSubmit,
  onBack,
}: CardPaymentProps) {
  const [number, setNumber] = useState("")
  const [name, setName] = useState("")
  const [expiry, setExpiry] = useState("")
  const [cvv, setCvv] = useState("")

  const digits = number.replace(/\D/g, "")
  const grouped = digits.replace(/(.{4})/g, "$1 ").trim()
  const masked = digits
    .padEnd(16, "•")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim()
  const brand = brandOf(digits)

  const valid = useMemo(() => {
    const expOk = /^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)
    return digits.length >= 16 && name.trim().length > 1 && expOk && cvv.length >= 3
  }, [digits, name, expiry, cvv])

  function handleExpiry(v: string) {
    const d = v.replace(/\D/g, "").slice(0, 4)
    setExpiry(d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (valid && status === "idle") onSubmit()
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-9 w-9 text-green-600" />
        </div>
        <h3 className="mt-4 text-xl font-bold text-slate-900">
          Payment Successful
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          {formatCurrency(amount)} paid. Your room is booked!
        </p>
        <p className="mt-4 text-xs text-slate-400">
          Redirecting to your bookings…
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Card visual */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 p-5 text-white shadow-lg">
        <div className="flex items-start justify-between">
          <div className="h-8 w-11 rounded-md bg-gradient-to-br from-amber-300 to-amber-500" />
          <span className="text-sm font-semibold tracking-wide">{brand}</span>
        </div>
        <p className="mt-6 font-mono text-xl tracking-[0.15em]">{masked}</p>
        <div className="mt-5 flex items-end justify-between text-xs">
          <div>
            <p className="text-[10px] uppercase text-white/50">Card Holder</p>
            <p className="font-medium tracking-wide">
              {name.trim() ? name.toUpperCase() : "YOUR NAME"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase text-white/50">Expires</p>
            <p className="font-medium">{expiry || "MM/YY"}</p>
          </div>
        </div>
      </div>

      <div>
        <Label>Card Number</Label>
        <Input
          inputMode="numeric"
          placeholder="1234 5678 9012 3456"
          value={grouped}
          onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").slice(0, 16))}
          maxLength={19}
          disabled={status === "processing"}
          required
        />
      </div>
      <div>
        <Label>Cardholder Name</Label>
        <Input
          placeholder="JANE GUEST"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={status === "processing"}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Expiry</Label>
          <Input
            inputMode="numeric"
            placeholder="MM/YY"
            value={expiry}
            onChange={(e) => handleExpiry(e.target.value)}
            maxLength={5}
            disabled={status === "processing"}
            required
          />
        </div>
        <div>
          <Label>CVV</Label>
          <Input
            inputMode="numeric"
            type="password"
            placeholder="123"
            value={cvv}
            onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
            maxLength={4}
            disabled={status === "processing"}
            required
          />
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
        <Lock className="h-3.5 w-3.5" /> Simulated secure payment — no real card is
        charged.
      </p>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={status === "processing"}
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        <Button type="submit" className="flex-1" disabled={!valid || status === "processing"}>
          {status === "processing" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Processing…
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4" /> Pay {formatCurrency(amount)}
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
