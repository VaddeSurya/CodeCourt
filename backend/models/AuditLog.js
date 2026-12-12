const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")

const AuditLog = sequelize.define("AuditLog", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  admin_id: { type: DataTypes.UUID, allowNull: false },
  action: { type: DataTypes.TEXT, allowNull: false },
  target_type: { type: DataTypes.TEXT, allowNull: false },
  target_id: { type: DataTypes.UUID },
  details: { type: DataTypes.JSONB, defaultValue: {} },
}, { tableName: "audit_logs", timestamps: true, createdAt: "created_at", updatedAt: false })

module.exports = AuditLog
