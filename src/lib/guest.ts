import { supabase } from "./supabase"
import type { Guest, Profile } from "./types"

// Returns the guests row linked to the current auth user, creating one from
// their profile on first use. This is how a self-service guest becomes a
// "guest record" that bookings can reference.
export async function ensureGuestRecord(
  profile: Profile,
): Promise<{ guest: Guest | null; error: string | null }> {
  const { data: existing, error: findErr } = await supabase
    .from("guests")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle()

  if (findErr) return { guest: null, error: findErr.message }
  if (existing) return { guest: existing as Guest, error: null }

  const { data: created, error: insertErr } = await supabase
    .from("guests")
    .insert({
      user_id: profile.id,
      name: profile.name || profile.email,
      email: profile.email,
    })
    .select()
    .single()

  if (insertErr) return { guest: null, error: insertErr.message }
  return { guest: created as Guest, error: null }
}
