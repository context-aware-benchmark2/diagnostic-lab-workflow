const express = require("express");
const { statements } = require("../db");

const router = express.Router();

router.post("/release-hold", (req, res) => {
  const { releaseHoldEnabled } = req.body || {};
  const value = releaseHoldEnabled ? 1 : 0;
  statements.releaseHoldSettingStmt.run(value, new Date().toISOString());
  res.json({ updated: true, releaseHoldEnabled: value });
});

module.exports = router;
