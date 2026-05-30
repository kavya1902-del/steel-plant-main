const db = require("../config/db");
const {
  analyzeSlagEvent,
  shouldGenerateSlagAlert
} = require("../services/slagAutomation");

function handleDbError(res, message, err) {
  return res.status(500).json({
    success: false,
    message,
    error: err.message
  });
}

function createSlagEvent(req, res) {
  const {
    event_id,
    process_id,
    furnace_id,
    heat_id,
    tap_id,
    process_area,
    slag_percentage,
    confidence_score,
    stream_temperature,
    detection_method,
    operator_name
  } = req.body;

  if (
    !event_id ||
    !furnace_id ||
    !heat_id ||
    !tap_id ||
    slag_percentage === undefined
  ) {
    return res.status(400).json({
      success: false,
      message:
        "event_id, furnace_id, heat_id, tap_id and slag_percentage are required"
    });
  }

  const analysis = analyzeSlagEvent({
    slag_percentage,
    confidence_score
  });

  const query = `
    INSERT INTO slag_events
    (
      event_id, process_id, furnace_id, heat_id, tap_id,
      process_area, slag_percentage, steel_percentage,
      confidence_score, stream_temperature, detection_method,
      status, severity, action_recommended, plc_signal,
      operator_name
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    query,
    [
      event_id,
      process_id || null,
      furnace_id,
      heat_id,
      tap_id,
      process_area || null,
      slag_percentage,
      analysis.steel_percentage,
      confidence_score || null,
      stream_temperature || null,
      detection_method || "Thermal Camera Simulation",
      analysis.status,
      analysis.severity,
      analysis.action_recommended,
      analysis.plc_signal,
      operator_name || null
    ],
    function (err) {
      if (err) {
        return handleDbError(res, "Failed to create slag event", err);
      }

      if (shouldGenerateSlagAlert(analysis.status)) {
        db.run(
          `
          INSERT INTO slag_alerts
          (
            event_id, furnace_id, heat_id,
            alert_type, severity, message, plc_signal
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            event_id,
            furnace_id,
            heat_id,
            analysis.status,
            analysis.severity,
            analysis.action_recommended,
            analysis.plc_signal
          ]
        );

        db.run(
          `
          INSERT INTO plc_signals
          (
            event_id, process_id, furnace_id,
            heat_id, signal_type, signal_value, status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            event_id,
            process_id || null,
            furnace_id,
            heat_id,
            analysis.plc_signal,
            analysis.plc_signal,
            "Sent"
          ]
        );
      }

      res.status(201).json({
        success: true,
        message: "Slag event created successfully",
        data: {
          id: this.lastID,
          event_id,
          furnace_id,
          heat_id,
          tap_id,
          slag_percentage,
          steel_percentage: analysis.steel_percentage,
          status: analysis.status,
          severity: analysis.severity,
          action_recommended: analysis.action_recommended,
          plc_signal: analysis.plc_signal
        }
      });
    }
  );
}

function getAllSlagEvents(req, res) {
  db.all(
    `
    SELECT * FROM slag_events
    ORDER BY created_at DESC
    `,
    [],
    (err, rows) => {
      if (err) {
        return handleDbError(res, "Failed to fetch slag events", err);
      }

      res.json({
        success: true,
        data: rows
      });
    }
  );
}

function getSlagEventById(req, res) {
  const { event_id } = req.params;

  db.get(
    `
    SELECT * FROM slag_events
    WHERE event_id = ?
    `,
    [event_id],
    (err, row) => {
      if (err) {
        return handleDbError(res, "Failed to fetch slag event", err);
      }

      if (!row) {
        return res.status(404).json({
          success: false,
          message: "Slag event not found"
        });
      }

      res.json({
        success: true,
        data: row
      });
    }
  );
}

function addSlagReading(req, res) {
  const {
    event_id,
    process_id,
    furnace_id,
    heat_id,
    tap_id,
    camera_id,
    frame_id,
    slag_percentage,
    confidence_score,
    stream_temperature,
    detection_method
  } = req.body;

  if (!event_id || slag_percentage === undefined) {
    return res.status(400).json({
      success: false,
      message: "event_id and slag_percentage are required"
    });
  }

  const analysis = analyzeSlagEvent({
    slag_percentage,
    confidence_score
  });

  db.run(
    `
    INSERT INTO slag_readings
    (
      event_id, process_id, furnace_id, heat_id, tap_id,
      camera_id, frame_id, slag_percentage,
      steel_percentage, confidence_score,
      stream_temperature, detection_method
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      event_id,
      process_id || null,
      furnace_id || null,
      heat_id || null,
      tap_id || null,
      camera_id || null,
      frame_id || null,
      slag_percentage,
      analysis.steel_percentage,
      confidence_score || null,
      stream_temperature || null,
      detection_method || "IR_CAMERA"
    ],
    function (err) {
      if (err) {
        return handleDbError(res, "Failed to insert slag reading", err);
      }

      db.run(
        `
        UPDATE slag_events
        SET slag_percentage = ?,
            steel_percentage = ?,
            confidence_score = ?,
            stream_temperature = ?,
            status = ?,
            severity = ?,
            action_recommended = ?,
            plc_signal = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE event_id = ?
        `,
        [
          slag_percentage,
          analysis.steel_percentage,
          confidence_score || null,
          stream_temperature || null,
          analysis.status,
          analysis.severity,
          analysis.action_recommended,
          analysis.plc_signal,
          event_id
        ]
      );

      if (shouldGenerateSlagAlert(analysis.status)) {
        db.run(
          `
          INSERT INTO slag_alerts
          (
            event_id, furnace_id, heat_id,
            alert_type, severity, message, plc_signal
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            event_id,
            furnace_id || null,
            heat_id || null,
            analysis.status,
            analysis.severity,
            analysis.action_recommended,
            analysis.plc_signal
          ]
        );

        db.run(
          `
          INSERT INTO plc_signals
          (
            event_id, process_id, furnace_id,
            heat_id, signal_type, signal_value, status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            event_id,
            process_id || null,
            furnace_id || null,
            heat_id || null,
            analysis.plc_signal,
            analysis.plc_signal,
            "Sent"
          ]
        );
      }

      res.status(201).json({
        success: true,
        message: "Slag reading added successfully",
        data: {
          reading_id: this.lastID,
          event_id,
          slag_percentage,
          steel_percentage: analysis.steel_percentage,
          status: analysis.status,
          severity: analysis.severity,
          plc_signal: analysis.plc_signal
        }
      });
    }
  );
}

function getSlagReadings(req, res) {
  const { event_id } = req.params;

  db.all(
    `
    SELECT * FROM slag_readings
    WHERE event_id = ?
    ORDER BY created_at DESC
    `,
    [event_id],
    (err, rows) => {
      if (err) {
        return handleDbError(res, "Failed to fetch slag readings", err);
      }

      res.json({
        success: true,
        data: rows
      });
    }
  );
}

function getActiveSlagAlerts(req, res) {
  db.all(
    `
    SELECT * FROM slag_alerts
    WHERE status = 'Active'
    ORDER BY created_at DESC
    `,
    [],
    (err, rows) => {
      if (err) {
        return handleDbError(res, "Failed to fetch slag alerts", err);
      }

      res.json({
        success: true,
        data: rows
      });
    }
  );
}

function resolveSlagAlert(req, res) {
  const { id } = req.params;

  db.run(
    `
    UPDATE slag_alerts
    SET status = 'Resolved',
        resolved_at = CURRENT_TIMESTAMP
    WHERE id = ?
    `,
    [id],
    function (err) {
      if (err) {
        return handleDbError(res, "Failed to resolve slag alert", err);
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: "Slag alert not found"
        });
      }

      res.json({
        success: true,
        message: "Slag alert resolved successfully"
      });
    }
  );
}

function getLatestPlcSignals(req, res) {
  db.all(
    `
    SELECT * FROM plc_signals
    ORDER BY created_at DESC
    LIMIT 20
    `,
    [],
    (err, rows) => {
      if (err) {
        return handleDbError(res, "Failed to fetch PLC signals", err);
      }

      res.json({
        success: true,
        data: rows
      });
    }
  );
}

function getSlagDashboardSummary(req, res) {
  const summaryQuery = `
    SELECT
      COUNT(*) AS total_events,
      SUM(CASE WHEN status = 'Normal' THEN 1 ELSE 0 END) AS normal_events,
      SUM(CASE WHEN status = 'Warning' THEN 1 ELSE 0 END) AS warning_events,
      SUM(CASE WHEN status = 'Slag Detected' THEN 1 ELSE 0 END) AS slag_detected_events,
      SUM(CASE WHEN status = 'Critical Slag Carryover' THEN 1 ELSE 0 END) AS critical_events,
      AVG(slag_percentage) AS average_slag_percentage
    FROM slag_events
  `;

  const alertQuery = `
    SELECT COUNT(*) AS active_alerts
    FROM slag_alerts
    WHERE status = 'Active'
  `;

  db.get(summaryQuery, [], (err, summary) => {
    if (err) {
      return handleDbError(res, "Failed to fetch slag dashboard summary", err);
    }

    db.get(alertQuery, [], (alertErr, alertData) => {
      if (alertErr) {
        return handleDbError(res, "Failed to fetch slag alert summary", alertErr);
      }

      res.json({
        success: true,
        data: {
          total_events: summary.total_events || 0,
          normal_events: summary.normal_events || 0,
          warning_events: summary.warning_events || 0,
          slag_detected_events: summary.slag_detected_events || 0,
          critical_events: summary.critical_events || 0,
          active_alerts: alertData.active_alerts || 0,
          average_slag_percentage: Number(
            (summary.average_slag_percentage || 0).toFixed(2)
          )
        }
      });
    });
  });
}

module.exports = {
  createSlagEvent,
  getAllSlagEvents,
  getSlagEventById,
  addSlagReading,
  getSlagReadings,
  getActiveSlagAlerts,
  resolveSlagAlert,
  getLatestPlcSignals,
  getSlagDashboardSummary
};
