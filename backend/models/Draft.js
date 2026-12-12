const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")

const Draft = sequelize.define("Draft", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id: { type: DataTypes.UUID, allowNull: false },
  question_id: { type: DataTypes.UUID, allowNull: false },
  assessment_id: { type: DataTypes.UUID },
  language: { type: DataTypes.TEXT, allowNull: false, defaultValue: "python" },
  code: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
  saved_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "drafts", timestamps: false })

module.exports = Draft
