const express = require("express");
const { statements } = require("../db");

const router = express.Router();

router.post("/amend", (req, res) => {
  const { resultId, value, flag } = req.body || {};
  if (!resultId || value === undefined || !flag) {
    return res.status(400).json({ error: "resultId, value and flag are required." });
  }
  const result = statements.getResultById.get(resultId);
  if (!result) {
    return res.status(404).json({ error: "Result not found." });
  }
  statements.resultAmendStmt.run(String(value), flag, new Date().toISOString(), resultId);
  res.json({ amended: true, resultId });
});

module.exports = router;
