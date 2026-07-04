import { Routes, Route, Navigate } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { RequireAuth } from "@/components/RequireAuth"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import ForgotPassword from "@/pages/ForgotPassword"
import ResetPassword from "@/pages/ResetPassword"
import Home from "@/pages/Home"
import BookRoom from "@/pages/guest/BookRoom"
import MyBookings from "@/pages/guest/MyBookings"
import Rooms from "@/pages/Rooms"
import Guests from "@/pages/Guests"
import Bookings from "@/pages/Bookings"
import Checkin from "@/pages/Checkin"
import Services from "@/pages/Services"
import Billing from "@/pages/Billing"
import Reports from "@/pages/Reports"
import SettingsPage from "@/pages/Settings"

export default function App() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Authenticated app shell */}
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Home />} />

        {/* Guest portal */}
        <Route
          path="/book"
          element={
            <RequireAuth roles={["guest"]}>
              <BookRoom />
            </RequireAuth>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <RequireAuth roles={["guest"]}>
              <MyBookings />
            </RequireAuth>
          }
        />

        <Route
          path="/rooms"
          element={
            <RequireAuth roles={["admin", "receptionist"]}>
              <Rooms />
            </RequireAuth>
          }
        />
        <Route
          path="/guests"
          element={
            <RequireAuth roles={["admin", "receptionist"]}>
              <Guests />
            </RequireAuth>
          }
        />
        <Route
          path="/bookings"
          element={
            <RequireAuth roles={["admin", "receptionist"]}>
              <Bookings />
            </RequireAuth>
          }
        />
        <Route
          path="/checkin"
          element={
            <RequireAuth roles={["admin", "receptionist"]}>
              <Checkin />
            </RequireAuth>
          }
        />
        <Route
          path="/services"
          element={
            <RequireAuth roles={["admin", "receptionist"]}>
              <Services />
            </RequireAuth>
          }
        />
        <Route
          path="/billing"
          element={
            <RequireAuth roles={["admin", "receptionist"]}>
              <Billing />
            </RequireAuth>
          }
        />
        <Route
          path="/reports"
          element={
            <RequireAuth roles={["admin"]}>
              <Reports />
            </RequireAuth>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireAuth roles={["admin"]}>
              <SettingsPage />
            </RequireAuth>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
