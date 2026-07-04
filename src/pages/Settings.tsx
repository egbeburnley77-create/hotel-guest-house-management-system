import { useEffect, useState, type FormEvent } from "react"
import { Building2, Users2, Save } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/context/AuthContext"
import { PageHeader } from "@/components/ui/PageHeader"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input, Label } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { Badge } from "@/components/ui/Badge"
import type { Profile, UserRole } from "@/lib/types"

const HOTEL_KEY = "hghms_hotel_settings"

export default function SettingsPage() {
  const { profile } = useAuth()
  const [hotel, setHotel] = useState({
    name: "Landmark Guest House",
    address: "Buea, Cameroon",
    currency: "USD",
    checkInTime: "14:00",
    checkOutTime: "11:00",
  })
  const [users, setUsers] = useState<Profile[]>([])
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(HOTEL_KEY)
    if (stored) setHotel(JSON.parse(stored))
    loadUsers()
  }, [])

  async function loadUsers() {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
    setUsers((data as Profile[]) ?? [])
  }

  function saveHotel(e: FormEvent) {
    e.preventDefault()
    localStorage.setItem(HOTEL_KEY, JSON.stringify(hotel))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function changeRole(id: string, role: UserRole) {
    await supabase.from("profiles").update({ role }).eq("id", id)
    loadUsers()
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Configure your hotel and manage users"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Building2 className="h-5 w-5 text-blue-600" /> Hotel Information
            </CardTitle>
            <CardDescription>
              Basic details used across the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveHotel} className="space-y-4">
              <div>
                <Label>Hotel Name</Label>
                <Input
                  value={hotel.name}
                  onChange={(e) => setHotel({ ...hotel, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Address</Label>
                <Input
                  value={hotel.address}
                  onChange={(e) =>
                    setHotel({ ...hotel, address: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Check-in Time</Label>
                  <Input
                    type="time"
                    value={hotel.checkInTime}
                    onChange={(e) =>
                      setHotel({ ...hotel, checkInTime: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label>Check-out Time</Label>
                  <Input
                    type="time"
                    value={hotel.checkOutTime}
                    onChange={(e) =>
                      setHotel({ ...hotel, checkOutTime: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <Button type="submit">
                  <Save className="h-4 w-4" /> Save Changes
                </Button>
                {saved && (
                  <span className="text-sm text-green-600">Saved!</span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Users2 className="h-5 w-5 text-blue-600" /> User Management
            </CardTitle>
            <CardDescription>
              Manage staff accounts and access levels
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {users.length === 0 && (
              <p className="text-sm text-slate-500">No users found.</p>
            )}
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {u.name || "Unnamed"}
                    {u.id === profile?.id && (
                      <Badge variant="blue" className="ml-2">
                        You
                      </Badge>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
                <Select
                  className="w-36"
                  value={u.role}
                  onChange={(e) =>
                    changeRole(u.id, e.target.value as UserRole)
                  }
                  disabled={u.id === profile?.id}
                >
                  <option value="guest">Guest</option>
                  <option value="receptionist">Receptionist</option>
                  <option value="admin">Admin</option>
                </Select>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
