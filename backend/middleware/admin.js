const { User } = require("../models")

async function adminOnly(req, res, next) {
  const user = await User.findByPk(req.user.id)
  if (!user || !user.is_admin) return res.status(403).json({ error: "admin access required" })
  next()
}

module.exports = adminOnly
