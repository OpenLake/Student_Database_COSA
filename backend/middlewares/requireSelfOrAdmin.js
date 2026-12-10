const { ROLE_GROUPS } = require("../utils/roles");

// Lets a request through only if the :userId in the URL is the logged-in
// user's own id, or the caller holds an admin role.
// Without this, anyone could read another person's records by changing the id.
module.exports = function requireSelfOrAdmin(paramName = "userId") {
  return (req, res, next) => {
    const isSelf = String(req.params[paramName]) === String(req.user._id);
    const isAdmin = ROLE_GROUPS.ADMIN.includes(req.user.role);

    if (!isSelf && !isAdmin) {
      return res.status(403).json({
        message: "Forbidden: you can only view your own records.",
      });
    }

    next();
  };
};
