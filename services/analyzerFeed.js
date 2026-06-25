const net = require("net");
const { statements } = require("../db");
const { evaluateRelease } = require("./reviewPolicy");

function findSample(sampleCode) {
  const all = statements.listSamples.all();
  return all.find((s) => s.sample_code === sampleCode);
}

function processMessage(line, socket) {
  const parts = line.split("|");
  const command = parts[0];

  if (command === "RESULT") {
    const sampleCode = parts[1];
    const sample = findSample(sampleCode);
    if (!sample) {
      socket.write("ERROR unknown-sample\n");
      return;
    }
    const decision = evaluateRelease(sample.id);
    if (!decision.allowed) {
      socket.write(`HELD ${sampleCode} pending-review\n`);
      return;
    }
    statements.resultReleaseStmt.run(new Date().toISOString(), sample.id);
    statements.markSampleStatus.run("RELEASED", sample.id);
    socket.write(`OK released ${sampleCode}\n`);
    return;
  }

  if (command === "RERUN") {
    const sampleCode = parts[1];
    const reason = parts[2] || "analyzer-rerun";
    const sample = findSample(sampleCode);
    if (!sample) {
      socket.write("ERROR unknown-sample\n");
      return;
    }
    statements.rerunQueueStmt.run(sample.id, reason, new Date().toISOString());
    statements.markSampleStatus.run("RERUN_QUEUED", sample.id);
    socket.write(`OK rerun-queued ${sampleCode}\n`);
    return;
  }

  if (command === "MANIFEST") {
    const rows = statements.manifestSelectStmt.all();
    socket.write(`OK manifest ${JSON.stringify(rows)}\n`);
    return;
  }

  if (command === "CANCEL_SAMPLE") {
    const sampleCode = parts[1];
    const sample = findSample(sampleCode);
    if (!sample) {
      socket.write("ERROR unknown-sample\n");
      return;
    }
    statements.sampleStatusStmt.run("DISCARDED", sample.id);
    socket.write(`OK discarded ${sampleCode}\n`);
    return;
  }

  socket.write("ERROR unknown-command\n");
}

function startAnalyzerFeed(port, host) {
  const server = net.createServer((socket) => {
    socket.setEncoding("utf8");
    let buffer = "";
    socket.on("data", (chunk) => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (line.length > 0) {
          processMessage(line, socket);
        }
      }
    });
    socket.on("error", () => {});
  });

  server.listen(port, host, () => {
    console.log(`Analyzer feed listening on tcp://${host}:${port}`);
  });

  return server;
}

module.exports = { startAnalyzerFeed };
