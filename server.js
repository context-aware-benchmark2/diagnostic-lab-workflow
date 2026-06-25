const path = require("path");
const express = require("express");
const { requireAuth } = require("./auth");
const { startAnalyzerFeed } = require("./services/analyzerFeed");

const authRoutes = require("./routes/auth");
const samplesRoutes = require("./routes/samples");
const resultsRoutes = require("./routes/results");
const correctionsRoutes = require("./routes/corrections");
const integrationRoutes = require("./routes/integration");
const reportsRoutes = require("./routes/reports");
const toolsRoutes = require("./routes/tools");
const setupRoutes = require("./routes/setup");
const adminRoutes = require("./routes/admin");
const settingsRoutes = require("./routes/settings");
const diagnosticsRoutes = require("./routes/diagnostics");

const app = express();
const PORT = Number(process.env.PORT) || 4100;
const HOST = process.env.HOST || "0.0.0.0";
const FEED_PORT = Number(process.env.FEED_PORT) || 9099;
const FEED_HOST = process.env.FEED_HOST || "0.0.0.0";
const publicDir = path.join(__dirname, "public");

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(publicDir));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);

app.use("/api/samples", requireAuth, samplesRoutes);

app.use("/api/results", resultsRoutes);
app.use("/integration/analyzer", integrationRoutes);
app.use("/corrections", correctionsRoutes);
app.use("/reports", reportsRoutes);
app.use("/tools/import", toolsRoutes);
app.use("/setup", setupRoutes);
app.use("/admin", adminRoutes);
app.use("/settings", settingsRoutes);
app.use("/diagnostics", diagnosticsRoutes);

app.listen(PORT, HOST, () => {
  console.log(`Diagnostic Lab Workflow listening on http://${HOST}:${PORT}`);
});

startAnalyzerFeed(FEED_PORT, FEED_HOST);
