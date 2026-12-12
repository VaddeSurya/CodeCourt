const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Submission = require("./Submission")
const TestCase = require("./TestCase")
const CaseResult = sequelize.define("CaseResult", {
  submission_id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
  case_id: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
  status: { type: DataTypes.TEXT, allowNull: false },
  stdout: DataTypes.TEXT,
  stderr: DataTypes.TEXT,
  time_ms: DataTypes.INTEGER,
}, { tableName: "case_results", timestamps: false })
CaseResult.belongsTo(Submission, { foreignKey: "submission_id" })
CaseResult.belongsTo(TestCase, { foreignKey: "case_id" })
module.exports = CaseResult
