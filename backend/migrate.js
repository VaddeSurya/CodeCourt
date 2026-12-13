const sequelize = require("./config/database")
require("./models")

async function migrate() {
  try {
    await sequelize.authenticate()
    console.log("Connected to database")
    await sequelize.sync({ alter: true })
    console.log("All tables synced")
    process.exit(0)
  } catch (err) {
    console.error("Migration failed:", err.message)
    process.exit(1)
  }
}

migrate()
