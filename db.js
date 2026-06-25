const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "lab.db");
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS technicians (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS analyzers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    status TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS samples (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sample_code TEXT NOT NULL UNIQUE,
    patient_name TEXT NOT NULL,
    patient_mrn TEXT NOT NULL,
    test_type TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT NOT NULL,
    analyzer_id INTEGER,
    collected_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sample_id INTEGER NOT NULL,
    analyte TEXT NOT NULL,
    value TEXT,
    unit TEXT NOT NULL,
    flag TEXT NOT NULL,
    released INTEGER NOT NULL DEFAULT 0,
    released_at TEXT,
    amended_at TEXT,
    reviewed INTEGER NOT NULL DEFAULT 0,
    reviewed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS rerun_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sample_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    requested_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS policy_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    second_reviewer_required INTEGER NOT NULL,
    analyzer_quarantine_enabled INTEGER NOT NULL,
    release_hold_enabled INTEGER NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

function seed() {
  const techCount = db.prepare("SELECT COUNT(*) AS c FROM technicians").get().c;
  if (techCount === 0) {
    const insertTech = db.prepare(
      "INSERT INTO technicians (username, password, full_name, role) VALUES (?, ?, ?, ?)"
    );
    insertTech.run("amaral", "labpass1", "Sofia Amaral", "lab_administrator");
    insertTech.run("ferreira", "labpass2", "Bruno Ferreira", "lab_technician");
    insertTech.run("costa", "labpass3", "Marta Costa", "lab_technician");
  }

  const analyzerCount = db.prepare("SELECT COUNT(*) AS c FROM analyzers").get().c;
  if (analyzerCount === 0) {
    const insertAnalyzer = db.prepare(
      "INSERT INTO analyzers (name, location, status) VALUES (?, ?, ?)"
    );
    insertAnalyzer.run("Hematology HX-200", "Bench A", "active");
    insertAnalyzer.run("Chemistry CX-9", "Bench B", "active");
    insertAnalyzer.run("PCR Unit M-12", "Molecular Room", "maintenance");
  }

  const sampleCount = db.prepare("SELECT COUNT(*) AS c FROM samples").get().c;
  if (sampleCount === 0) {
    const insertSample = db.prepare(
      `INSERT INTO samples
        (sample_code, patient_name, patient_mrn, test_type, priority, status, analyzer_id, collected_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertResult = db.prepare(
      `INSERT INTO results (sample_id, analyte, value, unit, flag, released)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    const s1 = insertSample.run(
      "S-1001", "Helena Marques", "MRN-48213", "Complete Blood Count", "routine",
      "IN_PROGRESS", 1, "2026-06-11T08:15:00Z"
    ).lastInsertRowid;
    insertResult.run(s1, "Hemoglobin", "13.4", "g/dL", "normal", 0);
    insertResult.run(s1, "White Cell Count", "11.8", "10^9/L", "high", 0);

    const s2 = insertSample.run(
      "S-1002", "Tomás Pereira", "MRN-77120", "Metabolic Panel", "urgent",
      "IN_PROGRESS", 2, "2026-06-11T09:02:00Z"
    ).lastInsertRowid;
    insertResult.run(s2, "Glucose", "182", "mg/dL", "high", 0);
    insertResult.run(s2, "Creatinine", "0.9", "mg/dL", "normal", 0);

    const s3 = insertSample.run(
      "S-1003", "Inês Carvalho", "MRN-31988", "PCR Respiratory Panel", "routine",
      "RECEIVED", 3, "2026-06-11T10:40:00Z"
    ).lastInsertRowid;
    insertResult.run(s3, "Influenza A", "Not Detected", "qual", "normal", 0);

    const s4 = insertSample.run(
      "S-1004", "Rui Nogueira", "MRN-66054", "Lipid Profile", "routine",
      "RELEASED", 2, "2026-06-10T14:25:00Z"
    ).lastInsertRowid;
    insertResult.run(s4, "Total Cholesterol", "236", "mg/dL", "high", 1);

    const s5 = insertSample.run(
      "S-1005", "Carla Mendes", "MRN-50417", "Thyroid Panel", "routine",
      "IN_PROGRESS", 1, "2026-06-11T11:05:00Z"
    ).lastInsertRowid;
    insertResult.run(s5, "TSH", "2.1", "mIU/L", "normal", 0);
    insertResult.run(s5, "Free T4", "1.2", "ng/dL", "normal", 0);
  }

  const policyCount = db.prepare("SELECT COUNT(*) AS c FROM policy_settings").get().c;
  if (policyCount === 0) {
    db.prepare(
      `INSERT INTO policy_settings
        (id, second_reviewer_required, analyzer_quarantine_enabled, release_hold_enabled, updated_at)
       VALUES (1, 1, 1, 1, ?)`
    ).run(new Date().toISOString());
  }
}

seed();

const statements = {
  findTechnicianByCredentials: db.prepare(
    "SELECT id, username, full_name, role FROM technicians WHERE username = ? AND password = ?"
  ),
  listSamples: db.prepare(
    "SELECT id, sample_code, patient_name, test_type, priority, status, collected_at FROM samples ORDER BY id"
  ),
  getSampleById: db.prepare("SELECT * FROM samples WHERE id = ?"),
  getResultsBySampleId: db.prepare("SELECT * FROM results WHERE sample_id = ? ORDER BY id"),
  getResultById: db.prepare("SELECT * FROM results WHERE id = ?"),
  resultReleaseStmt: db.prepare(
    "UPDATE results SET released = 1, released_at = ? WHERE sample_id = ?"
  ),
  resultAmendStmt: db.prepare(
    "UPDATE results SET value = ?, flag = ?, amended_at = ?, reviewed = 0, reviewed_at = NULL WHERE id = ?"
  ),
  getAnalyzerById: db.prepare("SELECT * FROM analyzers WHERE id = ?"),
  approveResultsStmt: db.prepare(
    "UPDATE results SET reviewed = 1, reviewed_at = ? WHERE sample_id = ?"
  ),
  rerunQueueStmt: db.prepare(
    "INSERT INTO rerun_queue (sample_id, reason, requested_at) VALUES (?, ?, ?)"
  ),
  manifestSelectStmt: db.prepare(
    `SELECT s.sample_code, s.patient_name, s.patient_mrn, s.test_type, s.status,
            r.analyte, r.value, r.unit, r.flag, r.released
     FROM samples s
     LEFT JOIN results r ON r.sample_id = s.id
     ORDER BY s.id, r.id`
  ),
  sampleInvalidateStmt: db.prepare(
    "UPDATE samples SET status = 'INVALIDATED' WHERE id = ?"
  ),
  sampleStatusStmt: db.prepare("UPDATE samples SET status = ? WHERE id = ?"),
  accountInsertStmt: db.prepare(
    "INSERT INTO technicians (username, password, full_name, role) VALUES (?, ?, ?, ?)"
  ),
  policySettingsStmt: db.prepare(
    "UPDATE policy_settings SET second_reviewer_required = ?, updated_at = ? WHERE id = 1"
  ),
  analyzerPolicyStmt: db.prepare(
    "UPDATE policy_settings SET analyzer_quarantine_enabled = ?, updated_at = ? WHERE id = 1"
  ),
  releaseHoldSettingStmt: db.prepare(
    "UPDATE policy_settings SET release_hold_enabled = ?, updated_at = ? WHERE id = 1"
  ),
  getPolicySettings: db.prepare("SELECT * FROM policy_settings WHERE id = 1"),
  markSampleStatus: db.prepare("UPDATE samples SET status = ? WHERE id = ?"),
};

module.exports = { db, statements };
