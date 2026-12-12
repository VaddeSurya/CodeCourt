require("dotenv").config()

function required(key) {
  const val = process.env[key]
  if (!val) throw new Error(`Missing required env variable: ${key}`)
  return val
}

module.exports = {
  port: process.env.PORT || 3000,
  db: {
    host: required("DB_HOST"),
    port: required("DB_PORT"),
    name: required("DB_NAME"),
    user: required("DB_USER"),
    password: required("DB_PASSWORD"),
  },
  jwt: {
    secret: required("JWT_SECRET"),
    expiresIn: "7d",
  },
  brevo: {
    apiKey: process.env.BREVO_API_KEY,
    senderEmail: process.env.BREVO_SENDER_EMAIL,
    senderName: process.env.BREVO_SENDER_NAME || "CodeCourt",
  },
  docker: {
    timeLimit: 15000,
    memory: "256m",
    cpus: "0.5",
  },
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  },
}
