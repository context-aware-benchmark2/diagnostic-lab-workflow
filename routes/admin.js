const express = require("express");
const { statements } = require("../db");

const router = express.Router();

router.get("/policy", (req, res) => {
  res.json({ policy: statements.getPolicySettings.get() });
});

router.post("/policy/review", (req, res) => {
  const { secondReviewerRequired } = req.body || {};
  const value = secondReviewerRequired ? 1 : 0;
  statements.policySettingsStmt.run(value, new Date().toISOString());
  res.json({ updated: true, secondReviewerRequired: value });
});

router.post("/policy/analyzer-quarantine", (req, res) => {
  const { quarantineEnabled } = req.body || {};
  const value = quarantineEnabled ? 1 : 0;
  statements.analyzerPolicyStmt.run(value, new Date().toISOString());
  res.json({ updated: true, quarantineEnabled: value });
});

module.exports = router;
