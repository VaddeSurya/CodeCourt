const { Organisation, Membership, User } = require("../models")

function generateSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

async function createOrganisation(name, ownerId) {
  let slug = generateSlug(name)
  const existing = await Organisation.findOne({ where: { slug } })
  if (existing) slug = slug + "-" + Date.now()
  const org = await Organisation.create({ name, slug })
  await Membership.create({
    org_id: org.id,
    user_id: ownerId,
    role: "owner",
    status: "active",
    joined_at: new Date(),
  })
  return org
}

async function getOrgById(orgId) {
  return Organisation.findByPk(orgId)
}

async function getOrgBySlug(slug) {
  return Organisation.findOne({ where: { slug } })
}

async function getUserOrgs(userId) {
  const memberships = await Membership.findAll({
    where: { user_id: userId, status: "active" },
    include: [{ model: Organisation, attributes: ["id", "name", "slug", "status"] }],
  })
  return memberships.map(m => ({
    ...m.Organisation.toJSON(),
    role: m.role,
  }))
}

async function getOrgMembers(orgId) {
  const memberships = await Membership.findAll({
    where: { org_id: orgId, status: "active" },
    include: [{ model: User, attributes: ["id", "email", "name"] }],
  })
  return memberships.map(m => ({
    ...m.User.toJSON(),
    role: m.role,
    joinedAt: m.joined_at,
  }))
}

async function getMembership(orgId, userId) {
  return Membership.findOne({ where: { org_id: orgId, user_id: userId, status: "active" } })
}

async function inviteMember(orgId, email, role) {
  const user = await User.findOne({ where: { email } })
  if (!user) return { error: "user not found with this email" }
  const existing = await Membership.findOne({ where: { org_id: orgId, user_id: user.id } })
  if (existing && existing.status === "active") return { error: "user is already a member" }
  if (existing && existing.status === "removed") {
    await existing.update({ status: "active", role, joined_at: new Date() })
    return { membership: existing, user }
  }
  if (!["author", "reviewer"].includes(role)) return { error: "role must be author or reviewer" }
  const membership = await Membership.create({
    org_id: orgId,
    user_id: user.id,
    role,
    status: "active",
    joined_at: new Date(),
  })
  return { membership, user }
}

async function removeMember(orgId, userId) {
  const membership = await Membership.findOne({ where: { org_id: orgId, user_id: userId } })
  if (!membership) return { error: "membership not found" }
  if (membership.role === "owner") return { error: "cannot remove the owner" }
  await membership.update({ status: "removed" })
  return { success: true }
}

async function updateMemberRole(orgId, userId, newRole) {
  const membership = await Membership.findOne({ where: { org_id: orgId, user_id: userId } })
  if (!membership) return { error: "membership not found" }
  if (membership.role === "owner") return { error: "cannot change owner role" }
  if (!["author", "reviewer"].includes(newRole)) return { error: "role must be author or reviewer" }
  await membership.update({ role: newRole })
  return { success: true }
}

module.exports = { createOrganisation, getOrgById, getOrgBySlug, getUserOrgs, getOrgMembers, getMembership, inviteMember, removeMember, updateMemberRole }
