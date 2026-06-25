const express = require("express");
const { statements } = require("../db");
const { evaluateRelease } = require("../services/reviewPolicy");

const router = express.Router();

router.post("/:id/release", (req, res) => {
  const sample = statements.getSampleById.get(req.params.id);
  if (!sample) {
    return res.status(404).json({ error: "Sample not found." });
  }
  const decision = evaluateRelease(sample.id);
  if (!decision.allowed) {
    return res.status(409).json({
      released: false,
      held: true,
      blocks: decision.blocks,
    });
  }
  statements.resultReleaseStmt.run(new Date().toISOString(), sample.id);
  statements.markSampleStatus.run("RELEASED", sample.id);
  res.json({ released: true, sampleId: sample.id });
});

module.exports = router;
