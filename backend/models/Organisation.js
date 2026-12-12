const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")

const Organisation = sequelize.define("Organisation", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.TEXT, allowNull: false },
  slug: { type: DataTypes.TEXT, allowNull: false, unique: true },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "active" },
}, { tableName: "organisations", timestamps: true, createdAt: "created_at", updatedAt: false })

module.exports = Organisation
