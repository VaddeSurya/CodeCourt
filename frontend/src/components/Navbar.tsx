import { Link, useLocation } from "react-router-dom"
import NotificationBell from "./NotificationBell"
import { useAuth } from "../context/AuthContext"

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()

  function isActive(path: string) {
    return location.pathname === path ? "text-white bg-white/10 rounded-lg" : "text-gray-300 hover:text-white hover:bg-white/5 rounded-lg"
  }

  return (
    <nav className="bg-gradient-to-r from-gray-900 to-gray-800 text-white px-6 py-2.5 flex justify-between items-center shadow-lg">
      <Link to="/" className="font-bold text-xl tracking-tight flex items-center gap-2">
        <span className="bg-blue-600 text-white w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold">CC</span>
        <span>CodeCourt</span>
      </Link>
      <div className="flex gap-1 items-center">
        <Link to="/" className={`px-3 py-2 text-sm font-medium transition ${isActive("/")}`}>Problems</Link>
        <Link to="/compiler" className={`px-3 py-2 text-sm font-medium transition ${isActive("/compiler")}`}>Compiler</Link>
        {user ? (
          <>
            <Link to="/orgs" className={`px-3 py-2 text-sm font-medium transition ${isActive("/orgs")}`}>Organisations</Link>
            <Link to="/my-assessments" className={`px-3 py-2 text-sm font-medium transition ${isActive("/my-assessments")}`}>Assessments</Link>
            {user?.is_admin && <Link to="/admin" className={`px-3 py-2 text-sm font-medium transition ${isActive("/admin")}`}>Admin</Link>}
            <div className="w-px h-6 bg-gray-600 mx-2" />
            <NotificationBell />
            <div className="flex items-center gap-2 ml-1">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold">{user.name.charAt(0).toUpperCase()}</div>
              <span className="text-sm text-gray-300 hidden md:block">{user.name}</span>
            </div>
            <button onClick={logout} className="ml-2 text-gray-400 hover:text-red-400 text-sm transition">Logout</button>
          </>
        ) : (
          <>
            <div className="w-px h-6 bg-gray-600 mx-2" />
            <Link to="/login" className="px-3 py-2 text-sm font-medium text-gray-300 hover:text-white transition">Login</Link>
            <Link to="/register" className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium transition">Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  )
}
