const express = require("express");
const { statements } = require("../db");
const { issueToken } = require("../auth");

const router = express.Router();

router.post("/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }
  const technician = statements.findTechnicianByCredentials.get(username, password);
  if (!technician) {
    return res.status(401).json({ error: "Invalid credentials." });
  }
  const token = issueToken(technician);
  res.json({ token, technician });
});

module.exports = router;
