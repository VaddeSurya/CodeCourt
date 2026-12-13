const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Organisation = require("./Organisation")
const User = require("./User")

const Assessment = sequelize.define("Assessment", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  org_id: { type: DataTypes.UUID, allowNull: false },
  title: { type: DataTypes.TEXT, allowNull: false },
  description: DataTypes.TEXT,
  duration_minutes: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 60 },
  window_start: DataTypes.DATE,
  window_end: DataTypes.DATE,
  schedule_mode: { type: DataTypes.TEXT, allowNull: false, defaultValue: "flexible" },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "draft" },
  created_by: { type: DataTypes.UUID, allowNull: false },
  clipboard_restricted: { type: DataTypes.BOOLEAN, defaultValue: false },
  tab_switch_detection: { type: DataTypes.BOOLEAN, defaultValue: false },
  edit_access: { type: DataTypes.TEXT, defaultValue: "all" },
  view_access: { type: DataTypes.TEXT, defaultValue: "all" },
    results_released: { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: "assessments", timestamps: true, createdAt: "created_at", updatedAt: false })

Assessment.belongsTo(Organisation, { foreignKey: "org_id" })
Assessment.belongsTo(User, { foreignKey: "created_by", as: "Creator" })
Organisation.hasMany(Assessment, { foreignKey: "org_id" })

module.exports = Assessment
