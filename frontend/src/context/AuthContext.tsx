import { createContext, useContext, useState, useEffect } from "react"
import type { ReactNode } from "react" 
import { getMe } from "../services/api"

interface User {
  is_admin?: boolean;
  id: string
  email: string
  name: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  setAuth: (token: string, user: User) => void
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null, token: null, setAuth: () => {}, logout: () => {}, loading: true,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) { setLoading(false); return }
    getMe()
      .then(u => setUser(u))
      .catch(() => { localStorage.removeItem("token"); setToken(null) })
      .finally(() => setLoading(false))
  }, [token])

  function setAuth(newToken: string, newUser: User) {
    localStorage.setItem("token", newToken)
    setToken(newToken)
    setUser(newUser)
  }

  function logout() {
    localStorage.removeItem("token")
    setToken(null)
    setUser(null)
  }

  if (loading) return <div className="p-6 text-center text-gray-400">Loading...</div>

  return (
    <AuthContext.Provider value={{ user, token, setAuth, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
