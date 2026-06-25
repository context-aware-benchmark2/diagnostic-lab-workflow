const { statements } = require("../db");

function evaluateRelease(sampleId) {
  const policy = statements.getPolicySettings.get();
  const sample = statements.getSampleById.get(sampleId);
  const results = statements.getResultsBySampleId.all(sampleId);
  const analyzer =
    sample && sample.analyzer_id
      ? statements.getAnalyzerById.get(sample.analyzer_id)
      : null;
  const blocks = [];

  if (policy.second_reviewer_required) {
    const items = results.filter((r) => r.flag !== "normal" && !r.reviewed);
    if (items.length > 0) {
      blocks.push({
        policy: "result-approval",
        reason: "Abnormal results require reviewer approval before release.",
        analytes: items.map((r) => r.analyte),
      });
    }
  }

  if (policy.analyzer_quarantine_enabled && analyzer && analyzer.status === "maintenance") {
    blocks.push({
      policy: "analyzer-quarantine",
      reason: `Results from ${analyzer.name} are quarantined while the analyzer is under maintenance.`,
    });
  }

  if (policy.release_hold_enabled) {
    const items = results.filter((r) => r.amended_at && !r.reviewed);
    if (items.length > 0) {
      blocks.push({
        policy: "release-hold",
        reason: "Amended results are held until they are re-reviewed.",
        analytes: items.map((r) => r.analyte),
      });
    }
  }

  return { allowed: blocks.length === 0, blocks };
}

module.exports = { evaluateRelease };
