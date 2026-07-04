import { useEffect, useState, type FormEvent } from "react"
import { Plus, Users, Pencil, Trash2, Mail, Phone } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { PageHeader } from "@/components/ui/PageHeader"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { EmptyState } from "@/components/ui/EmptyState"
import { Modal } from "@/components/ui/Modal"
import { Input, Label } from "@/components/ui/Input"
import { initials } from "@/lib/utils"
import type { Guest } from "@/lib/types"

export default function Guests() {
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Guest | null>(null)
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    id_number: "",
  })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from("guests")
      .select("*")
      .order("created_at", { ascending: false })
    setGuests((data as Guest[]) ?? [])
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({ name: "", email: "", phone: "", address: "", id_number: "" })
    setOpen(true)
  }

  function openEdit(g: Guest) {
    setEditing(g)
    setForm({
      name: g.name,
      email: g.email,
      phone: g.phone ?? "",
      address: g.address ?? "",
      id_number: g.id_number ?? "",
    })
    setOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const payload = {
      name: form.name,
      email: form.email,
      phone: form.phone || null,
      address: form.address || null,
      id_number: form.id_number || null,
    }
    if (editing) {
      await supabase.from("guests").update(payload).eq("id", editing.id)
    } else {
      await supabase.from("guests").insert(payload)
    }
    setOpen(false)
    load()
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this guest?")) return
    await supabase.from("guests").delete().eq("id", id)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Guest Management"
        subtitle="Manage guest profiles and information"
        action={
          guests.length > 0 && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Guest
            </Button>
          )
        }
      />

      {loading ? (
        <p className="text-slate-500">Loading guests...</p>
      ) : guests.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No guests yet"
          description="Add your first guest to start creating bookings"
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Your First Guest
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {guests.map((g) => (
            <Card key={g.id} className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                    {initials(g.name)}
                  </span>
                  <div>
                    <p className="font-semibold text-slate-900">{g.name}</p>
                    {g.id_number && (
                      <p className="text-xs text-slate-500">ID: {g.id_number}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(g)}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(g.id)}
                    className="rounded-md p-2 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400" /> {g.email}
                </p>
                {g.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" /> {g.phone}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Guest" : "Add New Guest"}
        description="Enter the guest details below"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Full Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <Label>ID Number</Label>
              <Input
                value={form.id_number}
                onChange={(e) =>
                  setForm({ ...form, id_number: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <Label>Address</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editing ? "Save Changes" : "Add Guest"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
