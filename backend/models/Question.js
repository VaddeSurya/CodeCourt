const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")

const Question = sequelize.define("Question", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  title: { type: DataTypes.TEXT, allowNull: false },
  statement: { type: DataTypes.TEXT, allowNull: false },
  difficulty: { type: DataTypes.TEXT, allowNull: false, defaultValue: "easy" },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "published" },
  tags: { type: DataTypes.ARRAY(DataTypes.TEXT), allowNull: false, defaultValue: [] },
  org_id: { type: DataTypes.UUID, allowNull: true },
  author_id: { type: DataTypes.UUID, allowNull: true },
  version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  starter_code: { type: DataTypes.JSONB, defaultValue: {} },
}, { tableName: "questions", timestamps: true, createdAt: "created_at", updatedAt: false })

module.exports = Question
