const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")

const IntegrityEvent = sequelize.define("IntegrityEvent", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  attempt_id: { type: DataTypes.UUID, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  assessment_id: { type: DataTypes.UUID, allowNull: false },
  event_type: { type: DataTypes.TEXT, allowNull: false },
  question_index: DataTypes.INTEGER,
  question_title: DataTypes.TEXT,
  details: DataTypes.TEXT,
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "integrity_events", timestamps: false })

module.exports = IntegrityEvent
