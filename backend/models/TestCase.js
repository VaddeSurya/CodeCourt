const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Question = require("./Question")
const TestCase = sequelize.define("TestCase", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  question_id: { type: DataTypes.UUID, allowNull: false },
  position: { type: DataTypes.INTEGER, allowNull: false },
  input: { type: DataTypes.TEXT, allowNull: false },
  expected_output: { type: DataTypes.TEXT, allowNull: false },
  hidden: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
}, { tableName: "test_cases", timestamps: false })
TestCase.belongsTo(Question, { foreignKey: "question_id" })
Question.hasMany(TestCase, { foreignKey: "question_id" })
module.exports = TestCase
