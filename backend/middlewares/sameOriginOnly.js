// Blocks cross-site state-changing requests (CSRF).
// A browser always sends an Origin header on a cross-site POST/PUT/PATCH/DELETE.
// If it is present and is not our own frontend, the request is refused.
// Requests with no Origin header (curl, server to server) carry no victim's
// browser cookies, so they are not a CSRF risk and are let through.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const normalize = (url) => (url || "").trim().replace(/\/+$/, "");

module.exports = function sameOriginOnly(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.headers.origin;
  if (!origin) return next();

  if (normalize(origin) === normalize(process.env.FRONTEND_URL)) return next();

  return res.status(403).json({ message: "Cross-site request blocked" });
};
