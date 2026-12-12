const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")

const AssessmentPermission = sequelize.define("AssessmentPermission", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  assessment_id: { type: DataTypes.UUID, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  permission: { type: DataTypes.TEXT, allowNull: false, defaultValue: "edit" },
}, { tableName: "assessment_permissions", timestamps: true, createdAt: "created_at", updatedAt: false })

module.exports = AssessmentPermission
