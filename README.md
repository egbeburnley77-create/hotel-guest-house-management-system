# Hotel & Guest House Management System (HGHMS)

A web-based Hotel and Guest House Management System built with **React + Vite**,
**Supabase** (auth + Postgres), and **Tailwind CSS**. It automates room booking,
guest management, check-in/check-out, billing, services, and reporting with
role-based access for **Admin**, **Receptionist**, and **Guest**.

This implements the system described in the LMUI final-year project report, with
the UI rebuilt to match the design screenshots in the report's appendix.

## Tech Stack

| Layer        | Technology                          |
| ------------ | ----------------------------------- |
| Frontend     | React 18, TypeScript, Vite          |
| Styling      | Tailwind CSS, lucide-react icons    |
| Routing      | react-router-dom                    |
| Backend      | Supabase (Postgres, Auth, RLS)      |

## Features

- **Authentication** — email/password sign in & registration via Supabase Auth,
  with role-based access control (admin / receptionist / guest).
- **Dashboard** — live KPIs: total/occupied/available rooms, guests, check-ins,
  check-outs, monthly revenue, occupancy rate + quick actions & recent activity.
- **Rooms** — create/edit/delete rooms with type, price, status.
- **Guests** — guest profiles with contact + ID details.
- **Bookings** — reservations with automatic nightly-total calculation and
  double-booking avoidance (only available rooms are selectable).
- **Check-In / Check-Out** — search + status filter, one-click check-in/out that
  updates room status.
- **Services** — additional guest services (laundry, room service, etc.).
- **Billing & Payments** — record payments, revenue/pending/transaction stats.
- **Reports** — revenue trend, room-type distribution, CSV export (admin).
- **Settings** — hotel info + user role management (admin).
- **Guest Portal** — self-service for `guest` accounts: a tailored dashboard,
  **Book a Room** (browse available rooms → pick dates → self-reserve), and
  **My Bookings** (view/cancel only their own reservations). Owner-scoped RLS
  ensures a guest can only see and manage their own data.

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up the Supabase backend

1. Create a project at [supabase.com](https://supabase.com) (on your own account).
2. Open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql),
   and run it. This creates all tables, the auto-profile trigger, RLS policies,
   and seed rooms/services.
3. In **Authentication → Providers → Email**, (optionally) disable "Confirm email"
   for faster local testing so new sign-ups can log in immediately.

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your project's values
(**Project Settings → API**):

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

### 3b. (For password reset) allow the redirect URL

The "Forgot password?" flow emails a link that returns the user to
`/reset-password`. In the Supabase dashboard → **Authentication → URL
Configuration**, make sure:
- **Site URL** is set (e.g. `http://localhost:3000` in dev), and
- **Redirect URLs** includes `http://localhost:3000/reset-password`
  (add your production URL too when you deploy).

Email delivery uses Supabase's built-in mailer (rate-limited, fine for testing);
configure custom SMTP for production.

### 4. Run the dev server

```bash
npm run dev
```

Open http://localhost:3000.

### 5. Create the first admin

Register a user, then in the Supabase **Table Editor → profiles**, set that user's
`role` to `admin`. From then on you can manage other users' roles in **Settings**.

## Role-Based Navigation

| Page                 | Admin | Receptionist | Guest |
| -------------------- | :---: | :----------: | :---: |
| Dashboard            |  ✅   |      ✅      |  ✅¹  |
| Book a Room (guest)  |  —    |      —       |  ✅   |
| My Bookings (guest)  |  —    |      —       |  ✅   |
| Bookings (staff mgmt)|  ✅   |      ✅      |  —    |
| Rooms                |  ✅   |      ✅      |  —    |
| Guests               |  ✅   |      ✅      |  —    |
| Check-In/Out         |  ✅   |      ✅      |  —    |
| Services             |  ✅   |      ✅      |  —    |
| Billing              |  ✅   |      —       |  —    |
| Reports              |  ✅   |      —       |  —    |
| Settings             |  ✅   |      —       |  —    |

¹ Guests get a tailored self-service dashboard (their stays + a booking CTA),
not the staff KPI dashboard.

## Scripts

```bash
npm run dev      # start dev server (port 3000)
npm run build    # type-check + production build
npm run preview  # preview the production build
```

## Data Model (ERD)

```
profiles (id, name, email, role)
rooms    (id, room_number, type, price, status, description)
guests   (id, name, email, phone, address, id_number)
bookings (id, guest_id→guests, room_id→rooms, check_in_date, check_out_date, status, total_amount)
payments (id, booking_id→bookings, amount, method, status)
services (id, name, price, description, category)
```
