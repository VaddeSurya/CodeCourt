require("dotenv").config()

module.exports = {
  port: process.env.PORT || 3000,
  db: {
    url: process.env.DATABASE_URL || null,
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 5432,
    name: process.env.DB_NAME || "codecourt",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "dev-secret-change-me",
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
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
}
