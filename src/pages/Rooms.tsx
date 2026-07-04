import { useEffect, useRef, useState, type FormEvent } from "react"
import { Plus, BedDouble, Pencil, Trash2, ImagePlus, X, Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { PageHeader } from "@/components/ui/PageHeader"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { EmptyState } from "@/components/ui/EmptyState"
import { Modal } from "@/components/ui/Modal"
import { Input, Label } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { formatCurrency } from "@/lib/utils"
import { uploadRoomImage, deleteRoomImage } from "@/lib/roomImages"
import type { Room, RoomStatus, RoomType } from "@/lib/types"

const statusVariant: Record<RoomStatus, "green" | "red" | "amber"> = {
  available: "green",
  occupied: "red",
  maintenance: "amber",
}

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)

  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    room_number: "",
    type: "Single" as RoomType,
    price: "",
    status: "available" as RoomStatus,
    description: "",
    image_urls: [] as string[],
  })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from("rooms")
      .select("*")
      .order("room_number")
    setRooms((data as Room[]) ?? [])
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setUploadError(null)
    setForm({
      room_number: "",
      type: "Single",
      price: "",
      status: "available",
      description: "",
      image_urls: [],
    })
    setOpen(true)
  }

  function openEdit(room: Room) {
    setEditing(room)
    setUploadError(null)
    setForm({
      room_number: room.room_number,
      type: room.type,
      price: String(room.price),
      status: room.status,
      description: room.description ?? "",
      image_urls: room.image_urls ?? [],
    })
    setOpen(true)
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    setUploading(true)
    setUploadError(null)
    for (const file of files) {
      const { url, error } = await uploadRoomImage(file)
      if (error) {
        setUploadError(error)
        break
      }
      if (url) {
        setForm((f) => ({ ...f, image_urls: [...f.image_urls, url] }))
      }
    }
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ""
  }

  function removeImage(url: string) {
    setForm((f) => ({
      ...f,
      image_urls: f.image_urls.filter((u) => u !== url),
    }))
    // Best-effort cleanup of the stored object.
    void deleteRoomImage(url)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const payload = {
      room_number: form.room_number,
      type: form.type,
      price: Number(form.price) || 0,
      status: form.status,
      description: form.description || null,
      image_urls: form.image_urls,
    }
    if (editing) {
      await supabase.from("rooms").update(payload).eq("id", editing.id)
    } else {
      await supabase.from("rooms").insert(payload)
    }
    setOpen(false)
    load()
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this room?")) return
    await supabase.from("rooms").delete().eq("id", id)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Room Management"
        subtitle="Manage your hotel rooms and availability"
        action={
          rooms.length > 0 && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Room
            </Button>
          )
        }
      />

      {loading ? (
        <p className="text-slate-500">Loading rooms...</p>
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No rooms added yet"
          description="Start by adding your first room to the system"
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Your First Room
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <Card key={room.id} className="overflow-hidden">
              {room.image_urls?.length > 0 ? (
                <div className="relative h-44 w-full bg-slate-100">
                  <img
                    src={room.image_urls[0]}
                    alt={`Room ${room.room_number}`}
                    className="h-full w-full object-cover"
                  />
                  {room.image_urls.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-slate-900/70 px-2 py-0.5 text-xs font-medium text-white">
                      +{room.image_urls.length - 1} more
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex h-44 w-full items-center justify-center bg-slate-100">
                  <BedDouble className="h-10 w-10 text-slate-300" />
                </div>
              )}
              <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    Room {room.room_number}
                  </p>
                  <p className="text-sm text-slate-500">{room.type}</p>
                </div>
                <Badge variant={statusVariant[room.status]}>
                  {room.status}
                </Badge>
              </div>
              {room.description && (
                <p className="mt-3 text-sm text-slate-500">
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
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(room)}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(room.id)}
                    className="rounded-md p-2 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Room" : "Add New Room"}
        description="Enter the room details below"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Room Number</Label>
            <Input
              value={form.room_number}
              onChange={(e) =>
                setForm({ ...form, room_number: e.target.value })
              }
              placeholder="101"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Room Type</Label>
              <Select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as RoomType })
                }
              >
                <option>Single</option>
                <option>Double</option>
                <option>Deluxe</option>
                <option>Suite</option>
              </Select>
            </div>
            <div>
              <Label>Price / night</Label>
              <Input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="75.00"
                required
              />
            </div>
          </div>
          <div>
            <Label>Status</Label>
            <Select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as RoomStatus })
              }
            >
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
            </Select>
          </div>
          <div>
            <Label>Description</Label>
            <Input
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Optional room description"
            />
          </div>

          {/* Room photos */}
          <div>
            <Label>Room Photos</Label>
            <div className="flex flex-wrap gap-3">
              {form.image_urls.map((url) => (
                <div
                  key={url}
                  className="group relative h-20 w-20 overflow-hidden rounded-lg border border-slate-200"
                >
                  <img src={url} alt="Room" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(url)}
                    className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {/* Native label-triggered file input — clicking the label opens
                  the file dialog without relying on a programmatic .click(). */}
              <label
                className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-slate-400 hover:text-slate-500 ${
                  uploading ? "pointer-events-none opacity-50" : ""
                }`}
              >
                {uploading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[11px]">Add</span>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFiles}
                />
              </label>
            </div>
            {uploadError && (
              <p className="mt-2 text-sm text-red-600">{uploadError}</p>
            )}
            <p className="mt-2 text-xs text-slate-400">
              Guests see the first photo as the room's cover. Max 5 MB each.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">{editing ? "Save Changes" : "Add Room"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
