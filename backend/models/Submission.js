const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const User = require("./User")
const Question = require("./Question")
const Submission = sequelize.define("Submission", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id: { type: DataTypes.UUID, allowNull: false },
  question_id: { type: DataTypes.UUID, allowNull: false },
  language: { type: DataTypes.TEXT, allowNull: false },
  code: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "queued" },
  verdict: DataTypes.TEXT,
  passed_count: DataTypes.INTEGER,
  total_count: DataTypes.INTEGER,
  score_fraction: DataTypes.DECIMAL,
  assessment_id: { type: DataTypes.UUID, allowNull: true },
  received_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  judged_at: DataTypes.DATE,
}, { tableName: "submissions", timestamps: false })
Submission.belongsTo(User, { foreignKey: "user_id" })
Submission.belongsTo(Question, { foreignKey: "question_id" })
module.exports = Submission
