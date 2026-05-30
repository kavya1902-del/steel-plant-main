const db = require("../config/db");
const { analyzeConveyorData } = require("../services/conveyorAutomation");
const { generateMockConveyorReading } = require("../utils/generateMockData");

function handleDbError(res, message, err) {
  return res.status(500).json({
    success: false,
    message,
    error: err.message
  });
}

function toNumber(value) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const numericValue = Number(value);
  return Number.isNaN(numericValue) ? undefined : numericValue;
}

function normalizeReadingPayload(input = {}, fallbackConveyorId) {
  return {
    conveyor_id: input.conveyor_id || fallbackConveyorId,
    speed: toNumber(input.speed),
    load_value: toNumber(input.load_value),
    vibration: toNumber(input.vibration),
    temperature: toNumber(input.temperature),
    motor_current: toNumber(input.motor_current)
  };
}

function isValidReadingPayload(payload) {
  return Boolean(
    payload.conveyor_id &&
      Number.isFinite(payload.speed) &&
      Number.isFinite(payload.load_value) &&
      Number.isFinite(payload.vibration) &&
      Number.isFinite(payload.temperature)
  );
}

function insertAlerts(conveyorId, alerts, callback) {
  if (alerts.length === 0) {
    return callback(null, []);
  }

  const alertQuery = `
    INSERT INTO conveyor_alerts
    (conveyor_id, alert_type, severity, message)
    VALUES (?, ?, ?, ?)
  `;

  const insertedAlerts = [];
  let completed = 0;
  let hasFailed = false;

  alerts.forEach((alert) => {
    db.run(
      alertQuery,
      [conveyorId, alert.alert_type, alert.severity, alert.message],
      function (err) {
        if (hasFailed) {
          return;
        }

        if (err) {
          hasFailed = true;
          return callback(err);
        }

        insertedAlerts.push({
          id: this.lastID,
          ...alert
        });

        completed += 1;

        if (completed === alerts.length) {
          return callback(null, insertedAlerts);
        }
      });
  });
}

function createConveyorReading(payload, callback) {
  const analysis = analyzeConveyorData(payload);

  const insertDataQuery = `
    INSERT INTO conveyor_data
    (conveyor_id, speed, load_value, vibration, temperature, motor_current, health_score, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    insertDataQuery,
    [
      payload.conveyor_id,
      payload.speed,
      payload.load_value,
      payload.vibration,
      payload.temperature,
      payload.motor_current || null,
      analysis.health_score,
      analysis.status
    ],
    function (insertErr) {
      if (insertErr) {
        return callback(insertErr);
      }

      const readingId = this.lastID;

      const updateConveyorQuery = `
        UPDATE conveyors
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE conveyor_id = ?
      `;

      db.run(
        updateConveyorQuery,
        [analysis.status, payload.conveyor_id],
        (updateErr) => {
          if (updateErr) {
            return callback(updateErr);
          }

          insertAlerts(payload.conveyor_id, analysis.alerts, (alertErr, alerts) => {
            if (alertErr) {
              return callback(alertErr);
            }

            return callback(null, {
              reading_id: readingId,
              conveyor_id: payload.conveyor_id,
              speed: payload.speed,
              load_value: payload.load_value,
              vibration: payload.vibration,
              temperature: payload.temperature,
              motor_current: payload.motor_current,
              health_score: analysis.health_score,
              status: analysis.status,
              alerts
            });
          });
        }
      );
    }
  );
}

function getAllConveyors(req, res) {
  const query = `
    SELECT
      c.conveyor_id,
      c.name,
      c.location,
      c.line_id,
      c.status,
      c.created_at,
      c.updated_at,
      cd.speed,
      cd.load_value,
      cd.vibration,
      cd.temperature,
      cd.motor_current,
      cd.health_score,
      cd.status AS latest_status,
      cd.created_at AS latest_reading_time
    FROM conveyors c
    LEFT JOIN conveyor_data cd
      ON cd.id = (
        SELECT id FROM conveyor_data
        WHERE conveyor_id = c.conveyor_id
        ORDER BY created_at DESC
        LIMIT 1
      )
    ORDER BY c.conveyor_id ASC
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      return handleDbError(res, "Failed to fetch conveyors", err);
    }

    return res.json({
      success: true,
      data: rows
    });
  });
}

function getConveyorById(req, res) {
  const { conveyor_id } = req.params;

  const query = `
    SELECT * FROM conveyors
    WHERE conveyor_id = ?
  `;

  db.get(query, [conveyor_id], (err, conveyor) => {
    if (err) {
      return handleDbError(res, "Failed to fetch conveyor", err);
    }

    if (!conveyor) {
      return res.status(404).json({
        success: false,
        message: "Conveyor not found"
      });
    }

    return res.json({
      success: true,
      data: conveyor
    });
  });
}

function addConveyor(req, res) {
  const { conveyor_id, name, location, line_id } = req.body;

  if (!conveyor_id || !name || !location) {
    return res.status(400).json({
      success: false,
      message: "conveyor_id, name and location are required"
    });
  }

  const query = `
    INSERT INTO conveyors (conveyor_id, name, location, line_id)
    VALUES (?, ?, ?, ?)
  `;

  db.run(query, [conveyor_id, name, location, line_id || null], function (err) {
    if (err) {
      return handleDbError(res, "Failed to add conveyor", err);
    }

    return res.status(201).json({
      success: true,
      message: "Conveyor added successfully",
      data: {
        id: this.lastID,
        conveyor_id,
        name,
        location,
        line_id
      }
    });
  });
}

function addConveyorReading(req, res) {
  const payload = normalizeReadingPayload(req.body);

  if (!isValidReadingPayload(payload)) {
    return res.status(400).json({
      success: false,
      message:
        "conveyor_id, speed, load_value, vibration and temperature are required"
    });
  }

  return createConveyorReading(payload, (err, createdReading) => {
    if (err) {
      return handleDbError(res, "Failed to insert conveyor reading", err);
    }

    return res.status(201).json({
      success: true,
      message:
        createdReading.alerts.length > 0
          ? "Conveyor reading added and alerts generated"
          : "Conveyor reading added successfully",
      data: createdReading
    });
  });
}

function getConveyorReadings(req, res) {
  const { conveyor_id } = req.params;

  const query = `
    SELECT * FROM conveyor_data
    WHERE conveyor_id = ?
    ORDER BY created_at DESC
    LIMIT 50
  `;

  db.all(query, [conveyor_id], (err, rows) => {
    if (err) {
      return handleDbError(res, "Failed to fetch conveyor readings", err);
    }

    return res.json({
      success: true,
      data: rows
    });
  });
}

function simulateConveyorReading(req, res) {
  const { conveyor_id } = req.params;
  const mockData = generateMockConveyorReading(conveyor_id, req.body || {});

  const payload = normalizeReadingPayload(mockData, conveyor_id);

  return createConveyorReading(payload, (err, createdReading) => {
    if (err) {
      return handleDbError(res, "Failed to simulate conveyor reading", err);
    }

    return res.status(201).json({
      success: true,
      message: "Conveyor simulation completed",
      data: createdReading
    });
  });
}

function simulateAllConveyors(req, res) {
  const { defaultOverride = {}, overridesByConveyor = {} } = req.body || {};
  const query = `SELECT conveyor_id FROM conveyors`;

  db.all(query, [], (err, conveyors) => {
    if (err) {
      return handleDbError(res, "Failed to fetch conveyors", err);
    }

    if (conveyors.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No conveyors found"
      });
    }

    const results = [];
    let completed = 0;
    let hasFailed = false;

    conveyors.forEach((conveyor) => {
      const perConveyorOverride =
        overridesByConveyor[conveyor.conveyor_id] || defaultOverride;

      const mockData = generateMockConveyorReading(
        conveyor.conveyor_id,
        perConveyorOverride
      );

      const payload = normalizeReadingPayload(mockData, conveyor.conveyor_id);

      createConveyorReading(payload, (createErr, createdReading) => {
        if (hasFailed) {
          return;
        }

        if (createErr) {
          hasFailed = true;
          return handleDbError(res, "Failed to simulate all conveyors", createErr);
        }

        results.push(createdReading);
        completed += 1;

        if (completed === conveyors.length) {
          return res.status(201).json({
            success: true,
            message: "Simulation completed for all conveyors",
            data: results
          });
        }
      });
    });
  });
}

function getActiveAlerts(req, res) {
  const query = `
    SELECT * FROM conveyor_alerts
    WHERE status = 'Active'
    ORDER BY created_at DESC
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      return handleDbError(res, "Failed to fetch active alerts", err);
    }

    return res.json({
      success: true,
      data: rows
    });
  });
}

function resolveAlert(req, res) {
  const { id } = req.params;

  const query = `
    UPDATE conveyor_alerts
    SET status = 'Resolved', resolved_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.run(query, [id], function (err) {
    if (err) {
      return handleDbError(res, "Failed to resolve alert", err);
    }

    if (this.changes === 0) {
      return res.status(404).json({
        success: false,
        message: "Alert not found"
      });
    }

    return res.json({
      success: true,
      message: "Alert resolved successfully"
    });
  });
}

function getDashboardSummary(req, res) {
  const summaryQuery = `
    SELECT
      COUNT(*) AS total_conveyors,
      SUM(CASE WHEN status = 'Normal' THEN 1 ELSE 0 END) AS normal_conveyors,
      SUM(CASE WHEN status = 'Warning' THEN 1 ELSE 0 END) AS warning_conveyors,
      SUM(CASE WHEN status = 'Critical' THEN 1 ELSE 0 END) AS critical_conveyors
    FROM conveyors
  `;

  const alertQuery = `
    SELECT COUNT(*) AS active_alerts
    FROM conveyor_alerts
    WHERE status = 'Active'
  `;

  const healthQuery = `
    SELECT AVG(health_score) AS average_health_score
    FROM (
      SELECT cd.health_score
      FROM conveyor_data cd
      INNER JOIN (
        SELECT conveyor_id, MAX(created_at) AS latest_time
        FROM conveyor_data
        GROUP BY conveyor_id
      ) latest
      ON cd.conveyor_id = latest.conveyor_id
      AND cd.created_at = latest.latest_time
    )
  `;

  db.get(summaryQuery, [], (err, summary) => {
    if (err) {
      return handleDbError(res, "Failed to fetch dashboard summary", err);
    }

    db.get(alertQuery, [], (alertErr, alertData) => {
      if (alertErr) {
        return handleDbError(res, "Failed to fetch alert summary", alertErr);
      }

      db.get(healthQuery, [], (healthErr, healthData) => {
        if (healthErr) {
          return handleDbError(res, "Failed to fetch health summary", healthErr);
        }

        return res.json({
          success: true,
          data: {
            total_conveyors: summary.total_conveyors || 0,
            normal_conveyors: summary.normal_conveyors || 0,
            warning_conveyors: summary.warning_conveyors || 0,
            critical_conveyors: summary.critical_conveyors || 0,
            active_alerts: alertData.active_alerts || 0,
            average_health_score: Number(
              (healthData.average_health_score || 0).toFixed(2)
            )
          }
        });
      });
    });
  });
}

function getHealthTrend(req, res) {
  const { conveyor_id } = req.params;

  const query = `
    SELECT 
      conveyor_id,
      health_score,
      speed,
      load_value,
      vibration,
      temperature,
      created_at
    FROM conveyor_data
    WHERE conveyor_id = ?
    ORDER BY created_at ASC
    LIMIT 30
  `;

  db.all(query, [conveyor_id], (err, rows) => {
    if (err) {
      return handleDbError(res, "Failed to fetch health trend", err);
    }

    return res.json({
      success: true,
      data: rows
    });
  });
}

module.exports = {
  getAllConveyors,
  getConveyorById,
  addConveyor,
  addConveyorReading,
  getConveyorReadings,
  simulateConveyorReading,
  simulateAllConveyors,
  getActiveAlerts,
  resolveAlert,
  getDashboardSummary,
  getHealthTrend
};
