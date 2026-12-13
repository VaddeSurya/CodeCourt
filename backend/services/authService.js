const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const crypto = require("crypto")
const config = require("../config")
const emailService = require("./emailService")
const { User } = require("../models")

async function registerUser(email, name, password) {
  const existing = await User.findOne({ where: { email } })
  if (existing) throw new Error("email already registered")
  const passwordHash = await bcrypt.hash(password, 10)
  const user = await User.create({ email, name, password_hash: passwordHash })
  const token = generateToken(user)
  checkPendingInvitations(user.id, email).catch(() => {})
  emailService.sendWelcome(email, name).catch(() => {})
  return { token, user: formatUser(user) }
}

async function loginUser(email, password) {
  const user = await User.findOne({ where: { email } })
  if (!user) throw new Error("invalid email or password")
  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) throw new Error("invalid email or password")
  const token = generateToken(user)
  checkPendingInvitations(user.id, email).catch(() => {})
  return { token, user: formatUser(user) }
}

async function getUserById(id) {
  const user = await User.findByPk(id, { attributes: ["id", "email", "name", "is_admin"] })
  if (!user) throw new Error("user not found")
  return user
}

async function forgotPassword(email) {
  const user = await User.findOne({ where: { email } })
  if (!user) return
  const token = crypto.randomBytes(32).toString("hex")
  const expires = new Date(Date.now() + 60 * 60 * 1000)
  await user.update({ reset_token: token, reset_token_expires: expires })
  await emailService.sendPasswordReset(email, user.name, token)
}

async function resetPassword(token, newPassword) {
  const user = await User.findOne({ where: { reset_token: token } })
  if (!user) throw new Error("invalid or expired reset link")
  if (new Date() > new Date(user.reset_token_expires)) throw new Error("reset link has expired")
  const hash = await bcrypt.hash(newPassword, 10)
  await user.update({ password_hash: hash, reset_token: null, reset_token_expires: null })
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, is_admin: user.is_admin || false },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  )
}

function formatUser(user) {
  return { id: user.id, email: user.email, name: user.name, is_admin: user.is_admin || false }
}

async function checkPendingInvitations(userId, email) {
  const { Invitation, Assessment } = require("../models")
  try {
    const invitations = await Invitation.findAll({ where: { email } })
    if (invitations.length > 0) {
      const { notifyUser } = require("../socket")
      for (const inv of invitations) {
        const assess = await Assessment.findByPk(inv.assessment_id)
        if (assess && assess.status === "published") {
          notifyUser(userId, "invitation", { assessmentTitle: assess.title, assessmentId: assess.id })
        }
      }
    }
  } catch (err) { console.error("checkPendingInvitations error:", err.message) }
}

module.exports = { registerUser, loginUser, getUserById, forgotPassword, resetPassword, checkPendingInvitations }
