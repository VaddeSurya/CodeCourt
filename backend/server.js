const config = require("./config")
const express = require("express")
const cors = require("cors")
const http = require("http")
const sequelize = require("./config/database")
const { initSocket } = require("./socket")
const mountRoutes = require("./routes")

const app = express()
const server = http.createServer(app)
initSocket(server)

app.use(cors({ origin: config.cors.origin, credentials: true }))
app.use(express.json({ limit: "5mb" }))

mountRoutes(app)

if (require.main === module) {
  sequelize.authenticate()
    .then(() => { console.log("database connected"); server.listen(config.port, () => console.log(`server running on http://localhost:${config.port}`)) })
    .catch(err => console.error("database connection failed:", err))
}

module.exports = app
