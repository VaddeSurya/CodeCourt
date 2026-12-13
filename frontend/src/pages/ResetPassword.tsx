import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import api from "../services/api"

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get("token") || ""
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { setError("Passwords don't match"); return }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return }
    setLoading(true)
    setError("")
    try {
      await api.post("/auth/reset-password", { token, password })
      setDone(true)
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to reset password")
    }
    setLoading(false)
  }

  if (!token) {
    return (
      <div className="max-w-md mx-auto mt-20 p-6 text-center">
        <h1 className="text-2xl font-bold mb-4 text-red-600">Invalid Link</h1>
        <p className="text-gray-600 mb-4">This reset link is invalid or expired.</p>
        <Link to="/forgot-password" className="text-blue-600 hover:underline">Request a new link</Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="max-w-md mx-auto mt-20 p-6 text-center">
        <h1 className="text-2xl font-bold mb-4 text-green-600">Password Reset!</h1>
        <p className="text-gray-600 mb-4">Your password has been updated.</p>
        <Link to="/login" className="text-blue-600 hover:underline font-medium">Go to Login</Link>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto mt-20 p-6">
      <h1 className="text-2xl font-bold mb-6">Set New Password</h1>
      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
      <form onSubmit={handleSubmit}>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="New password" required className="w-full border rounded px-4 py-2 mb-3" />
        <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Confirm password" required className="w-full border rounded px-4 py-2 mb-4" />
        <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50">
          {loading ? "Resetting..." : "Reset Password"}
        </button>
      </form>
    </div>
  )
}
