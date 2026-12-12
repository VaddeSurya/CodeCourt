import { Route, Navigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import Login from "../pages/Login"
import Register from "../pages/Register"

function GuestOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><div className="text-gray-400">Loading...</div></div>
  if (user) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function AuthRoutes() {
  return (
    <>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
    </>
  )
}
