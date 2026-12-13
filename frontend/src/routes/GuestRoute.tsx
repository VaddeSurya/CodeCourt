import { Navigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

export default function GuestRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><div className="text-gray-400">Loading...</div></div>
  if (user) return <Navigate to="/" replace />
  return <>{children}</>
}
