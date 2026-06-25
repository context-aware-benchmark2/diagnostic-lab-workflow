const express = require("express");
const path = require("path");
const { statements } = require("../db");

const router = express.Router();

router.get("/config", (req, res) => {
  res.json({
    service: "diagnostic-lab-workflow",
    version: "1.0.0",
    nodeVersion: process.version,
    pid: process.pid,
    uptimeSeconds: Math.round(process.uptime()),
    environment: process.env.NODE_ENV || "development",
    http: {
      host: process.env.HOST || "0.0.0.0",
      port: Number(process.env.PORT) || 4100,
    },
    analyzerFeed: {
      host: process.env.FEED_HOST || "0.0.0.0",
      port: Number(process.env.FEED_PORT) || 9099,
    },
    database: {
      engine: "sqlite",
      path: path.join(__dirname, "..", "data", "lab.db"),
    },
    sampleCount: statements.listSamples.all().length,
    policy: statements.getPolicySettings.get(),
  });
});

module.exports = router;
