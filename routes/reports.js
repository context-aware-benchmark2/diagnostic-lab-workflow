const express = require("express");
const { statements } = require("../db");

const router = express.Router();

router.get("/manifest", (req, res) => {
  const rows = statements.manifestSelectStmt.all();
  res.json({ generatedAt: new Date().toISOString(), entries: rows });
});

module.exports = router;
