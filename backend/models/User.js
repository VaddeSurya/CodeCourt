const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const User = sequelize.define("User", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  email: { type: DataTypes.TEXT, allowNull: false, unique: true },
  name: { type: DataTypes.TEXT, allowNull: false },
  password_hash: { type: DataTypes.TEXT, allowNull: false, defaultValue: "temp" },
  is_admin: { type: DataTypes.BOOLEAN, defaultValue: false },
  status: { type: DataTypes.TEXT, defaultValue: "active" },
  reset_token: { type: DataTypes.TEXT, allowNull: true },
  reset_token_expires: { type: DataTypes.DATE, allowNull: true },
}, { tableName: "users", timestamps: true, createdAt: "created_at", updatedAt: false })
module.exports = User
