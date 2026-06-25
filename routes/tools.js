const express = require("express");
const { statements } = require("../db");

const router = express.Router();

router.post("/invalidate", (req, res) => {
  const { sampleId } = req.body || {};
  if (!sampleId) {
    return res.status(400).json({ error: "sampleId is required." });
  }
  const sample = statements.getSampleById.get(sampleId);
  if (!sample) {
    return res.status(404).json({ error: "Sample not found." });
  }
  statements.sampleInvalidateStmt.run(sample.id);
  res.json({ invalidated: true, sampleId: sample.id });
});

module.exports = router;
