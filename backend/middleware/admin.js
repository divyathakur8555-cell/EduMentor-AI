/**
 * Restricts route access to users with the 'admin' role.
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges are required to access analytics.' });
  }
  next();
}

module.exports = requireAdmin;
