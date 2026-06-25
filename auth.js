const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "lab-workflow-signing-key";
const TOKEN_TTL = "8h";

function issueToken(technician) {
  return jwt.sign(
    {
      sub: technician.id,
      username: technician.username,
      role: technician.role,
      name: technician.full_name,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Authentication required." });
  }
  try {
    req.technician = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired session." });
  }
}

module.exports = { issueToken, requireAuth, JWT_SECRET };
