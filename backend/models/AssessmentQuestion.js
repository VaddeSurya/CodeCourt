const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Assessment = require("./Assessment")
const Question = require("./Question")

const AssessmentQuestion = sequelize.define("AssessmentQuestion", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  assessment_id: { type: DataTypes.UUID, allowNull: false },
  question_id: { type: DataTypes.UUID, allowNull: false },
  position: { type: DataTypes.INTEGER, allowNull: false },
  marks: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
}, { tableName: "assessment_questions", timestamps: false })

AssessmentQuestion.belongsTo(Assessment, { foreignKey: "assessment_id" })
AssessmentQuestion.belongsTo(Question, { foreignKey: "question_id" })
Assessment.hasMany(AssessmentQuestion, { foreignKey: "assessment_id" })

module.exports = AssessmentQuestion
