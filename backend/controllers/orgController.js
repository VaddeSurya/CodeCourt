const { notifyUser } = require("../socket")
const emailService = require("../services/emailService")
const orgService = require("../services/orgService")

async function create(req, res) {
  const { name } = req.body
  if (!name) return res.status(400).json({ error: "name is required" })
  if (name.length < 2) return res.status(400).json({ error: "name must be at least 2 characters" })
  const org = await orgService.createOrganisation(name, req.user.id)
  res.json(org)
}

async function getMyOrgs(req, res) {
  const orgs = await orgService.getUserOrgs(req.user.id)
  res.json(orgs)
}

async function getOrg(req, res) {
  const org = await orgService.getOrgById(req.params.orgId)
  if (!org) return res.status(404).json({ error: "organisation not found" })
  const membership = await orgService.getMembership(org.id, req.user.id)
  if (!membership) return res.status(403).json({ error: "you are not a member of this organisation" })
  res.json({ ...org.toJSON(), role: membership.role })
}

async function getMembers(req, res) {
  const membership = await orgService.getMembership(req.params.orgId, req.user.id)
  if (!membership) return res.status(403).json({ error: "you are not a member" })
  const members = await orgService.getOrgMembers(req.params.orgId)
  res.json(members)
}

async function invite(req, res) {
  // Will notify after adding
  const { email, role } = req.body
  if (!email || !role) return res.status(400).json({ error: "email and role required" })
  const membership = await orgService.getMembership(req.params.orgId, req.user.id)
  if (!membership || membership.role !== "owner") return res.status(403).json({ error: "only the owner can invite members" })
  const result = await orgService.inviteMember(req.params.orgId, email, role)
  if (result.error) return res.status(400).json({ error: result.error })
  // notify new member via socket
  const { User, Organisation } = require("../models")
  const invitedUser = await User.findOne({ where: { email } })
  const org = await Organisation.findByPk(req.params.orgId)
  if (invitedUser && org) {
    notifyUser(invitedUser.id, "org-added", { orgName: org.name, role })
    emailService.sendOrgInvite(email, org.name, role).catch(() => {})
    const members = await orgService.getOrgMembers(req.params.orgId)
    for (const m of members) {
      if (m.id !== invitedUser.id) notifyUser(m.id, "member-joined", { name: invitedUser.name, email, role, orgName: org.name })
    }
  }
  res.json({ message: "member added", user: result.user.name, role })
}

async function remove(req, res) {
  const membership = await orgService.getMembership(req.params.orgId, req.user.id)
  if (!membership || membership.role !== "owner") return res.status(403).json({ error: "only the owner can remove members" })
  const result = await orgService.removeMember(req.params.orgId, req.params.userId)
  if (result.error) return res.status(400).json({ error: result.error })
  res.json({ message: "member removed" })
}

async function updateRole(req, res) {
  const { role } = req.body
  if (!role) return res.status(400).json({ error: "role is required" })
  const membership = await orgService.getMembership(req.params.orgId, req.user.id)
  if (!membership || membership.role !== "owner") return res.status(403).json({ error: "only the owner can change roles" })
  const result = await orgService.updateMemberRole(req.params.orgId, req.params.userId, role)
  if (result.error) return res.status(400).json({ error: result.error })
  res.json({ message: "role updated" })
}

module.exports = { create, getMyOrgs, getOrg, getMembers, invite, remove, updateRole }
