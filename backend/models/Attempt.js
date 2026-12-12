const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Assessment = require("./Assessment")
const User = require("./User")

const Attempt = sequelize.define("Attempt", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  assessment_id: { type: DataTypes.UUID, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  started_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  ends_at: { type: DataTypes.DATE, allowNull: false },
  finished_at: DataTypes.DATE,
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "in_progress" },
}, { tableName: "attempts", timestamps: false })

Attempt.belongsTo(Assessment, { foreignKey: "assessment_id" })
Attempt.belongsTo(User, { foreignKey: "user_id" })
Assessment.hasMany(Attempt, { foreignKey: "assessment_id" })

module.exports = Attempt
