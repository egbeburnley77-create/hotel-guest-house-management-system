import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Hotel, UserPlus } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { Input, Label } from "@/components/ui/Input"
import { Button } from "@/components/ui/Button"

export default function Register() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    // Public sign-ups are always guests. Staff roles are granted by an admin
    // in Settings, and the DB trigger enforces this server-side regardless of
    // what any client sends.
    const { error } = await signUp(name, email, password, "guest")
    setLoading(false)
    if (error) {
      setError(error)
      return
    }
    setSuccess(true)
    setTimeout(() => navigate("/login"), 1500)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50">
            <Hotel className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Hotel Management System
          </h1>
          <p className="mt-1 text-sm text-slate-500">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            You're creating a <span className="font-semibold">guest</span>{" "}
            account. Staff access is assigned by an administrator.
          </p>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
              Account created! Redirecting to login...
            </p>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating..." : "Register"}
          </Button>

          <Link to="/login" className="block">
            <Button type="button" variant="outline" size="lg" className="w-full">
              Back to Login
            </Button>
          </Link>
        </form>
      </div>
    </div>
  )
}
