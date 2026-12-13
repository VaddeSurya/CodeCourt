const authService = require("../services/authService")

async function register(req, res) {
  const { email, name, password } = req.body
  if (!email || !name || !password) return res.status(400).json({ error: "email, name and password required" })
  if (password.length < 6) return res.status(400).json({ error: "password must be at least 6 characters" })
  try {
    const result = await authService.registerUser(email, name, password)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
}

async function login(req, res) {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: "email and password required" })
  try {
    const result = await authService.loginUser(email, password)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
}

async function getMe(req, res) {
  try {
    const user = await authService.getUserById(req.user.id)
    res.json(user)
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
}

async function forgotPassword(req, res) {
  const { email } = req.body
  if (!email) return res.status(400).json({ error: "email is required" })
  try {
    await authService.forgotPassword(email)
    res.json({ message: "If that email exists, a reset link has been sent." })
  } catch (err) {
    res.json({ message: "If that email exists, a reset link has been sent." })
  }
}

async function resetPassword(req, res) {
  const { token, password } = req.body
  if (!token || !password) return res.status(400).json({ error: "token and password required" })
  if (password.length < 6) return res.status(400).json({ error: "password must be at least 6 characters" })
  try {
    await authService.resetPassword(token, password)
    res.json({ message: "Password has been reset. You can now log in." })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
}

module.exports = { register, login, getMe, forgotPassword, resetPassword }
