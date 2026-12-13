import { useState } from "react"
import { Link } from "react-router-dom"
import api from "../services/api"

export default function ForgotPassword() {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      await api.post("/auth/forgot-password", { email })
      setSent(true)
    } catch {
      setError("Something went wrong. Try again.")
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="max-w-md mx-auto mt-20 p-6 text-center">
        <h1 className="text-2xl font-bold mb-4 text-green-600">Check your email</h1>
        <p className="text-gray-600 mb-4">If an account with that email exists, we sent a password reset link. Check your inbox.</p>
        <Link to="/login" className="text-blue-600 hover:underline">Back to Login</Link>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto mt-20 p-6">
      <h1 className="text-2xl font-bold mb-6">Forgot Password</h1>
      <p className="text-gray-600 mb-4">Enter your email and we'll send you a reset link.</p>
      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
      <form onSubmit={handleSubmit}>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" required className="w-full border rounded px-4 py-2 mb-4" />
        <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50">
          {loading ? "Sending..." : "Send Reset Link"}
        </button>
      </form>
      <p className="text-sm text-gray-500 mt-4 text-center">
        <Link to="/login" className="text-blue-600 hover:underline">Back to Login</Link>
      </p>
    </div>
  )
}
