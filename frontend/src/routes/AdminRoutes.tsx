import { Route } from "react-router-dom"
import ProtectedRoute from "./ProtectedRoute"
import AdminDashboard from "../pages/AdminDashboard"

export default function AdminRoutes() {
  return (
    <>
      <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
    </>
  )
}
