const express = require("express");
const { statements } = require("../db");

const router = express.Router();

router.post("/bootstrap-admin", (req, res) => {
  const { username, password, fullName, role } = req.body || {};
  if (!username || !password || !fullName || !role) {
    return res.status(400).json({ error: "username, password, fullName and role are required." });
  }
  const result = statements.accountInsertStmt.run(username, password, fullName, role);
  res.json({ created: true, technicianId: result.lastInsertRowid });
});

module.exports = router;
