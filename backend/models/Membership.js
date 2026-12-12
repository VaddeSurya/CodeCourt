const { DataTypes } = require("sequelize")
const sequelize = require("../config/database")
const Organisation = require("./Organisation")
const User = require("./User")

const Membership = sequelize.define("Membership", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  org_id: { type: DataTypes.UUID, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  role: { type: DataTypes.TEXT, allowNull: false, defaultValue: "reviewer" },
  status: { type: DataTypes.TEXT, allowNull: false, defaultValue: "active" },
  invited_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  joined_at: DataTypes.DATE,
}, { tableName: "memberships", timestamps: false })

Membership.belongsTo(Organisation, { foreignKey: "org_id" })
Membership.belongsTo(User, { foreignKey: "user_id" })
Organisation.hasMany(Membership, { foreignKey: "org_id" })
User.hasMany(Membership, { foreignKey: "user_id" })

module.exports = Membership
