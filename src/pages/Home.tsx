import { useAuth } from "@/context/AuthContext"
import Dashboard from "./Dashboard"
import GuestDashboard from "./guest/GuestDashboard"

// Routes the "/" landing to the right dashboard for the user's role.
export default function Home() {
  const { profile } = useAuth()
  return profile?.role === "guest" ? <GuestDashboard /> : <Dashboard />
}
