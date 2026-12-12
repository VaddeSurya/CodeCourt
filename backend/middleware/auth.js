const jwt = require("jsonwebtoken")
const config = require("../config")
require("dotenv").config()

function authMiddleware(req, res, next) {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ error: "no token provided" })
  const token = header.split(" ")[1]
  if (!token) return res.status(401).json({ error: "no token provided" })
  try {
    const decoded = jwt.verify(token, config.jwt.secret)
    req.user = decoded
    next()
  } catch {
    res.status(401).json({ error: "invalid token" })
  }
}

module.exports = authMiddleware
