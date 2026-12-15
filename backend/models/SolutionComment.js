const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Solution = require("./Solution")
const User = require("./User")

const SolutionComment = sequelize.define("SolutionComment", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  solution_id: { type: DataTypes.UUID, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  body: { type: DataTypes.TEXT, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "solution_comments", timestamps: false })

SolutionComment.belongsTo(Solution, { foreignKey: "solution_id" })
SolutionComment.belongsTo(User, { foreignKey: "user_id" })
Solution.hasMany(SolutionComment, { foreignKey: "solution_id" })

module.exports = SolutionComment
