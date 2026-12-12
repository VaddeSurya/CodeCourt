const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Assessment = require("./Assessment")
const User = require("./User")

const Invitation = sequelize.define("Invitation", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  assessment_id: { type: DataTypes.UUID, allowNull: false },
  email: { type: DataTypes.TEXT, allowNull: false },
  user_id: DataTypes.UUID,
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "pending" },
  sent_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "invitations", timestamps: false })

Invitation.belongsTo(Assessment, { foreignKey: "assessment_id" })
Invitation.belongsTo(User, { foreignKey: "user_id" })
Assessment.hasMany(Invitation, { foreignKey: "assessment_id" })

module.exports = Invitation
