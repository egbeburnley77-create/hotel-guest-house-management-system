import { useEffect, useState, type FormEvent } from "react"
import { Plus, ClipboardList, Pencil, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { PageHeader } from "@/components/ui/PageHeader"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { EmptyState } from "@/components/ui/EmptyState"
import { Modal } from "@/components/ui/Modal"
import { Input, Label } from "@/components/ui/Input"
import { formatCurrency } from "@/lib/utils"
import type { Service } from "@/lib/types"

export default function Services() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState({
    name: "",
    price: "",
    category: "",
    description: "",
  })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from("services")
      .select("*")
      .order("name")
    setServices((data as Service[]) ?? [])
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({ name: "", price: "", category: "", description: "" })
    setOpen(true)
  }

  function openEdit(s: Service) {
    setEditing(s)
    setForm({
      name: s.name,
      price: String(s.price),
      category: s.category ?? "",
      description: s.description ?? "",
    })
    setOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const payload = {
      name: form.name,
      price: Number(form.price) || 0,
      category: form.category || null,
      description: form.description || null,
    }
    if (editing) {
      await supabase.from("services").update(payload).eq("id", editing.id)
    } else {
      await supabase.from("services").insert(payload)
    }
    setOpen(false)
    load()
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this service?")) return
    await supabase.from("services").delete().eq("id", id)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Services"
        subtitle="Manage additional guest services and pricing"
        action={
          services.length > 0 && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Service
            </Button>
          )
        }
      />

      {loading ? (
        <p className="text-slate-500">Loading services...</p>
      ) : services.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No services yet"
          description="Add extra services like laundry, room service or spa"
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Your First Service
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{s.name}</p>
                  {s.category && (
                    <Badge variant="blue" className="mt-1">
                      {s.category}
                    </Badge>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(s)}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="rounded-md p-2 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {s.description && (
                <p className="mt-3 text-sm text-slate-500">{s.description}</p>
              )}
              <p className="mt-4 text-xl font-bold text-slate-900">
                {formatCurrency(s.price)}
              </p>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Service" : "Add New Service"}
        description="Enter the service details below"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Service Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Price</Label>
              <Input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Category</Label>
              <Input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Housekeeping"
              />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Input
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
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
              {editing ? "Save Changes" : "Add Service"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
