const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { conveyorsSeedData } = require("../data/conveyorsSeedData");
const { pieceCountSeedData } = require("../data/pieceCountSeedData");
const { slagSeedData } = require("../data/slagSeedData");

const schemaPath = path.join(__dirname, "schema.sql");
const schema = fs.readFileSync(schemaPath, "utf8");

db.exec(schema, (err) => {
  if (err) {
    console.error("Error creating tables:", err.message);
    process.exit(1);
  }

  console.log("Database tables created successfully.");

  const insertQuery = `
    INSERT OR IGNORE INTO conveyors 
    (conveyor_id, name, location, line_id)
    VALUES (?, ?, ?, ?)
  `;

  conveyorsSeedData.forEach((conveyor) => {
    db.run(insertQuery, [
      conveyor.conveyor_id,
      conveyor.name,
      conveyor.location,
      conveyor.line_id
    ]);
  });

  console.log("Default conveyor data inserted.");

  const pieceBatchQuery = `
    INSERT OR IGNORE INTO piece_batches
    (
      batch_id, process_id, product_type, section_size, length, grade,
      line_id, machine_id, shift, operator_name, expected_count,
      actual_count, difference, accuracy_percentage, status, severity, alert_message
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  pieceCountSeedData.forEach((batch) => {
    db.run(pieceBatchQuery, [
      batch.batch_id,
      batch.process_id,
      batch.product_type,
      batch.section_size,
      batch.length,
      batch.grade,
      batch.line_id,
      batch.machine_id,
      batch.shift,
      batch.operator_name,
      batch.expected_count,
      batch.actual_count,
      batch.expected_count * -1,
      0,
      batch.status,
      "Low",
      "Batch created and counting started"
    ]);
  });

  console.log("Default piece count data inserted.");

  const slagEventQuery = `
    INSERT OR IGNORE INTO slag_events
    (
      event_id, process_id, furnace_id, heat_id, tap_id,
      process_area, slag_percentage, steel_percentage,
      confidence_score, stream_temperature, detection_method,
      status, severity, action_recommended, plc_signal,
      operator_name
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  slagSeedData.forEach((slag) => {
    const slagPercentage = slag.slag_percentage;
    const confidence = slag.confidence_score;
    
    let status = "Normal";
    let severity = "Low";
    let action_recommended = "Continue tapping";
    let plc_signal = "NO_SIGNAL";

    if (slagPercentage >= 50 && confidence >= 80) {
      status = "Critical Slag Carryover";
      severity = "Critical";
      action_recommended = "Stop tapping immediately and trigger slag stopper";
      plc_signal = "STOP_TAPPING_SIGNAL";
    } else if (slagPercentage >= 35 && confidence >= 80) {
      status = "Slag Detected";
      severity = "High";
      action_recommended = "Alert operator and prepare tapping stop";
      plc_signal = "SLAG_ALERT_SIGNAL";
    } else if (slagPercentage >= 20) {
      status = "Warning";
      severity = "Medium";
      action_recommended = "Monitor slag percentage closely";
      plc_signal = "WARNING_SIGNAL";
    }

    db.run(slagEventQuery, [
      slag.event_id,
      slag.process_id,
      slag.furnace_id,
      slag.heat_id,
      slag.tap_id,
      slag.process_area,
      slagPercentage,
      100 - slagPercentage,
      confidence,
      slag.stream_temperature,
      slag.detection_method,
      status,
      severity,
      action_recommended,
      plc_signal,
      slag.operator_name
    ]);
  });

  console.log("Default slag event data inserted.");
  db.close();
});
