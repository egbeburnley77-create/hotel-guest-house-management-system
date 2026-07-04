// Domain types for the Hotel & Guest House Management System.
// Mirrors the Supabase schema in /supabase/schema.sql and the project ERD.

export type UserRole = "admin" | "receptionist" | "guest"

export interface Profile {
  id: string
  name: string
  email: string
  role: UserRole
  created_at: string
}

export type RoomStatus = "available" | "occupied" | "maintenance"
export type RoomType = "Single" | "Double" | "Deluxe" | "Suite"

export interface Room {
  id: string
  room_number: string
  type: RoomType
  price: number
  status: RoomStatus
  description: string | null
  image_urls: string[]
  created_at: string
}

export interface Guest {
  id: string
  user_id: string | null
  name: string
  email: string
  phone: string | null
  address: string | null
  id_number: string | null
  created_at: string
}

export type BookingStatus =
  | "confirmed"
  | "checked_in"
  | "checked_out"
  | "cancelled"

export interface Booking {
  id: string
  guest_id: string
  room_id: string
  check_in_date: string
  check_out_date: string
  status: BookingStatus
  total_amount: number
  created_at: string
  // Joined relations (optional, populated by select queries)
  guest?: Guest
  room?: Room
}

export type PaymentStatus = "paid" | "pending" | "refunded"
export type PaymentMethod = "cash" | "card" | "mobile"

export interface Payment {
  id: string
  booking_id: string
  amount: number
  method: PaymentMethod
  status: PaymentStatus
  created_at: string
  booking?: Booking
}

export interface Service {
  id: string
  name: string
  price: number
  description: string | null
  category: string | null
  created_at: string
}
