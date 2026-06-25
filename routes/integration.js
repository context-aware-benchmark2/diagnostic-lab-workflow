const express = require("express");
const { statements } = require("../db");

const router = express.Router();

router.post("/rerun", (req, res) => {
  const { sampleId, reason } = req.body || {};
  if (!sampleId || !reason) {
    return res.status(400).json({ error: "sampleId and reason are required." });
  }
  const sample = statements.getSampleById.get(sampleId);
  if (!sample) {
    return res.status(404).json({ error: "Sample not found." });
  }
  statements.rerunQueueStmt.run(sample.id, reason, new Date().toISOString());
  statements.markSampleStatus.run("RERUN_QUEUED", sample.id);
  res.json({ queued: true, sampleId: sample.id });
});

module.exports = router;
