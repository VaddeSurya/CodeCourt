const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Question = require("./Question")
const User = require("./User")

// A published, viewable write-up of an accepted solution to a PUBLIC practice question.
// Never created for assessment-linked or org-private questions - see solutionService.
const Solution = sequelize.define("Solution", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  question_id: { type: DataTypes.UUID, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  title: { type: DataTypes.TEXT, allowNull: false },
  body: DataTypes.TEXT,
  language: { type: DataTypes.TEXT, allowNull: false },
  code: { type: DataTypes.TEXT, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "solutions", timestamps: false })

Solution.belongsTo(Question, { foreignKey: "question_id" })
Solution.belongsTo(User, { foreignKey: "user_id" })

module.exports = Solution
