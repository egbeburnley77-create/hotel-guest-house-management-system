import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Hotel, Mail } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { Input, Label } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"

export default function ForgotPassword() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error } = await resetPassword(email)
    setLoading(false)
    if (error) {
      setError(error)
      return
    }
    setSent(true)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50">
            <Hotel className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Reset your password
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        {sent ? (
          <div className="mt-8 space-y-4">
            <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
              If an account exists for <span className="font-semibold">{email}</span>,
              a password reset link is on its way. Check your inbox (and spam).
            </div>
            <Link to="/login" className="block">
              <Button variant="outline" size="lg" className="w-full">
                Back to Login
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              <Mail className="h-4 w-4" />
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>

            <Link to="/login" className="block">
              <Button type="button" variant="outline" size="lg" className="w-full">
                Back to Login
              </Button>
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}
