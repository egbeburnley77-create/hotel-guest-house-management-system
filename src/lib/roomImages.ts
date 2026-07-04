import { supabase } from "./supabase"

const BUCKET = "room-images"
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

// Uploads a single image to the public room-images bucket and returns its
// public URL. Only staff can upload (enforced by storage RLS).
export async function uploadRoomImage(
  file: File,
): Promise<{ url: string | null; error: string | null }> {
  if (!file.type.startsWith("image/")) {
    return { url: null, error: "Only image files are allowed." }
  }
  if (file.size > MAX_BYTES) {
    return { url: null, error: "Image must be 5 MB or smaller." }
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
  const path = `${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  })
  if (error) return { url: null, error: error.message }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}

// Best-effort delete of a previously uploaded image by its public URL.
export async function deleteRoomImage(url: string): Promise<void> {
  const marker = `/${BUCKET}/`
  const idx = url.indexOf(marker)
  if (idx === -1) return
  const path = url.slice(idx + marker.length)
  await supabase.storage.from(BUCKET).remove([path])
}
