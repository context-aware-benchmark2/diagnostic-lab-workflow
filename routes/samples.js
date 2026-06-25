const express = require("express");
const { statements } = require("../db");
const { evaluateRelease } = require("../services/reviewPolicy");

const router = express.Router();

router.get("/", (req, res) => {
  const samples = statements.listSamples.all();
  res.json({ samples });
});

router.get("/:id", (req, res) => {
  const sample = statements.getSampleById.get(req.params.id);
  if (!sample) {
    return res.status(404).json({ error: "Sample not found." });
  }
  const results = statements.getResultsBySampleId.all(sample.id);
  const analyzer = sample.analyzer_id
    ? statements.getAnalyzerById.get(sample.analyzer_id)
    : null;
  const release = evaluateRelease(sample.id);
  res.json({ sample, results, analyzer, release });
});

router.post("/:id/approve", (req, res) => {
  const sample = statements.getSampleById.get(req.params.id);
  if (!sample) {
    return res.status(404).json({ error: "Sample not found." });
  }
  statements.approveResultsStmt.run(new Date().toISOString(), sample.id);
  res.json({ approved: true, sampleId: sample.id });
});

module.exports = router;
