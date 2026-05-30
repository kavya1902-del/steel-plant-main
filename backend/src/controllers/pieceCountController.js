const db = require("../config/db");
const {
  analyzePieceBatch,
  shouldCreateMismatchAlert,
  buildBatchReport
} = require("../services/pieceCountAutomation");
const { generateMockPieceCountReading } = require("../utils/generatePieceCountMockData");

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

function normalizeBatchPayload(input = {}) {
  return {
    batch_id: input.batch_id,
    process_id: input.process_id || null,
    product_type: input.product_type,
    section_size: input.section_size || null,
    length: input.length || null,
    grade: input.grade || null,
    line_id: input.line_id || null,
    machine_id: input.machine_id || null,
    shift: input.shift || null,
    operator_name: input.operator_name || null,
    expected_count: toNumber(input.expected_count)
  };
}

function normalizeReadingPayload(input = {}, fallbackBatchId) {
  return {
    batch_id: input.batch_id || fallbackBatchId,
    process_id: input.process_id || null,
    line_id: input.line_id || null,
    machine_id: input.machine_id || null,
    sensor_id: input.sensor_id || null,
    camera_id: input.camera_id || null,
    frame_id: input.frame_id || null,
    object_id: input.object_id || null,
    signal_type: input.signal_type || "SENSOR",
    detected_count: toNumber(input.detected_count) || 1,
    confidence_score:
      input.confidence_score === undefined || input.confidence_score === null
        ? null
        : toNumber(input.confidence_score),
    crossing_direction: input.crossing_direction || null
  };
}

function loadBatch(batchId, callback) {
  db.get(
    `SELECT * FROM piece_batches WHERE batch_id = ?`,
    [batchId],
    (err, batch) => {
      if (err) {
        return callback(err);
      }

      if (!batch) {
        return callback(new Error("Batch not found"));
      }

      return callback(null, batch);
    }
  );
}

function loadBatchById(batchId, callback) {
  db.get(
    `SELECT * FROM piece_batches WHERE batch_id = ?`,
    [batchId],
    (err, batch) => {
      if (err) {
        return callback(err);
      }

      if (!batch) {
        return callback(new Error("Batch not found"));
      }

      return callback(null, batch);
    }
  );
}

function refreshBatchState(batchId, actualCount, callback) {
  loadBatch(batchId, (err, batch) => {
    if (err) {
      return callback(err);
    }

    const analysis = analyzePieceBatch({
      expected_count: batch.expected_count,
      actual_count: actualCount
    });

    const statusToStore = analysis.status === "Invalid" ? "Invalid" : analysis.status;

    const updateQuery = `
      UPDATE piece_batches
      SET actual_count = ?,
          difference = ?,
          accuracy_percentage = ?,
          status = ?,
          severity = ?,
          alert_message = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE batch_id = ?
    `;

    db.run(
      updateQuery,
      [
        actualCount,
        analysis.difference,
        analysis.accuracy_percentage,
        statusToStore,
        analysis.severity,
        analysis.alert_message,
        batchId
      ],
      (updateErr) => {
        if (updateErr) {
          return callback(updateErr);
        }

        return callback(null, {
          ...batch,
          actual_count: actualCount,
          difference: analysis.difference,
          accuracy_percentage: analysis.accuracy_percentage,
          status: statusToStore,
          severity: analysis.severity,
          alert_message: analysis.alert_message
        });
      }
    );
  });
}

function saveMismatchAlert(batchId, analysis, callback) {
  if (!shouldCreateMismatchAlert(analysis.status)) {
    return callback(null);
  }

  const alertQuery = `
    INSERT INTO piece_count_alerts
    (batch_id, alert_type, severity, message)
    VALUES (?, ?, ?, ?)
  `;

  db.run(
    alertQuery,
    [batchId, analysis.status, analysis.severity, analysis.alert_message],
    function (err) {
      if (err) {
        return callback(err);
      }

      return callback(null, this.lastID);
    }
  );
}

function insertReadingRow(reading, callback) {
  const insertReadingQuery = `
    INSERT INTO piece_count_readings
    (
      batch_id, process_id, line_id, machine_id, sensor_id, camera_id,
      frame_id, object_id, signal_type, detected_count,
      confidence_score, crossing_direction
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    insertReadingQuery,
    [
      reading.batch_id,
      reading.process_id,
      reading.line_id,
      reading.machine_id,
      reading.sensor_id,
      reading.camera_id,
      reading.frame_id,
      reading.object_id,
      reading.signal_type,
      reading.detected_count,
      reading.confidence_score,
      reading.crossing_direction
    ],
    function (err) {
      if (err) {
        return callback(err);
      }

      return callback(null, this.lastID);
    }
  );
}

function createBatch(req, res) {
  const payload = normalizeBatchPayload(req.body);

  if (!payload.batch_id || !payload.product_type || payload.expected_count === undefined) {
    return res.status(400).json({
      success: false,
      message: "batch_id, product_type and expected_count are required"
    });
  }

  const analysis = analyzePieceBatch({
    expected_count: payload.expected_count,
    actual_count: 0
  });

  const query = `
    INSERT INTO piece_batches
    (
      batch_id, process_id, product_type, section_size, length, grade,
      line_id, machine_id, shift, operator_name, expected_count,
      actual_count, difference, accuracy_percentage, status, severity, alert_message
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    query,
    [
      payload.batch_id,
      payload.process_id,
      payload.product_type,
      payload.section_size,
      payload.length,
      payload.grade,
      payload.line_id,
      payload.machine_id,
      payload.shift,
      payload.operator_name,
      payload.expected_count,
      0,
      analysis.difference,
      analysis.accuracy_percentage,
      "In Progress",
      "Low",
      "Batch created and counting started"
    ],
    function (err) {
      if (err) {
        return handleDbError(res, "Failed to create batch", err);
      }

      return res.status(201).json({
        success: true,
        message: "Piece counting batch created successfully",
        data: {
          id: this.lastID,
          ...payload,
          actual_count: 0,
          difference: analysis.difference,
          accuracy_percentage: analysis.accuracy_percentage,
          status: "In Progress"
        }
      });
    }
  );
}

function getAllBatches(req, res) {
  const query = `
    SELECT * FROM piece_batches
    ORDER BY created_at DESC
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      return handleDbError(res, "Failed to fetch batches", err);
    }

    return res.json({
      success: true,
      data: rows
    });
  });
}

function getBatchById(req, res) {
  const { batch_id } = req.params;

  loadBatch(batch_id, (err, batch) => {
    if (err) {
      if (err.message === "Batch not found") {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      return handleDbError(res, "Failed to fetch batch", err);
    }

    return res.json({
      success: true,
      data: batch
    });
  });
}

function updateBatchCount(req, res, nextCount, signalType) {
  const { batch_id } = req.params;

  loadBatch(batch_id, (err, batch) => {
    if (err) {
      if (err.message === "Batch not found") {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      return handleDbError(res, "Failed to fetch batch", err);
    }

    const actualCount = Math.max(0, nextCount(batch));

    refreshBatchState(batch_id, actualCount, (updateErr, updatedBatch) => {
      if (updateErr) {
        return handleDbError(res, "Failed to update batch count", updateErr);
      }

      return insertReadingRow(
        {
          batch_id: batch.batch_id,
          process_id: batch.process_id,
          line_id: batch.line_id,
          machine_id: batch.machine_id,
          signal_type: signalType,
          detected_count: 1,
          confidence_score: null,
          crossing_direction: null
        },
        (readingErr) => {
          if (readingErr) {
            return handleDbError(res, "Failed to save count reading", readingErr);
          }

          return res.json({
            success: true,
            message: "Piece count updated successfully",
            data: updatedBatch
          });
        }
      );
    });
  });
}

function incrementCount(req, res) {
  return updateBatchCount(req, res, (batch) => Number(batch.actual_count) + 1, "MANUAL_INCREMENT");
}

function decrementCount(req, res) {
  return updateBatchCount(req, res, (batch) => Number(batch.actual_count) - 1, "MANUAL_DECREMENT");
}

function verifyBatch(req, res) {
  const { batch_id } = req.params;

  loadBatch(batch_id, (err, batch) => {
    if (err) {
      if (err.message === "Batch not found") {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      return handleDbError(res, "Failed to fetch batch", err);
    }

    const analysis = analyzePieceBatch(batch);

    const updateQuery = `
      UPDATE piece_batches
      SET difference = ?,
          accuracy_percentage = ?,
          status = ?,
          severity = ?,
          alert_message = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE batch_id = ?
    `;

    db.run(
      updateQuery,
      [
        analysis.difference,
        analysis.accuracy_percentage,
        analysis.status,
        analysis.severity,
        analysis.alert_message,
        batch_id
      ],
      function (updateErr) {
        if (updateErr) {
          return handleDbError(res, "Failed to verify batch", updateErr);
        }

        saveMismatchAlert(batch_id, analysis, (alertErr) => {
          if (alertErr) {
            return handleDbError(res, "Failed to create alert", alertErr);
          }

          return res.json({
            success: true,
            message: "Batch verified successfully",
            data: {
              ...batch,
              ...analysis
            }
          });
        });
      }
    );
  });
}

function addSensorReading(req, res) {
  const payload = normalizeReadingPayload(req.body);

  if (!payload.batch_id) {
    return res.status(400).json({
      success: false,
      message: "batch_id is required"
    });
  }

  loadBatch(payload.batch_id, (err, batch) => {
    if (err) {
      if (err.message === "Batch not found") {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      return handleDbError(res, "Failed to fetch batch", err);
    }

    insertReadingRow(
      {
        ...payload,
        process_id: payload.process_id || batch.process_id,
        line_id: payload.line_id || batch.line_id,
        machine_id: payload.machine_id || batch.machine_id
      },
      (insertErr, readingId) => {
        if (insertErr) {
          return handleDbError(res, "Failed to insert count reading", insertErr);
        }

        const newCount = Number(batch.actual_count) + Number(payload.detected_count);

        refreshBatchState(payload.batch_id, newCount, (updateErr, updatedBatch) => {
          if (updateErr) {
            return handleDbError(res, "Failed to update batch count", updateErr);
          }

          return res.status(201).json({
            success: true,
            message: "Sensor/camera reading added and count updated",
            data: {
              reading_id: readingId,
              batch: updatedBatch
            }
          });
        });
      }
    );
  });
}

function simulatePieceReading(req, res) {
  const { batch_id } = req.params;
  const mockPayload = generateMockPieceCountReading(batch_id, req.body || {});

  req.body = mockPayload;
  return addSensorReading(req, res);
}

function correctCount(req, res) {
  const { batch_id } = req.params;
  const correctedCount = toNumber(req.body.corrected_count);
  const { correction_reason, corrected_by } = req.body;

  if (correctedCount === undefined) {
    return res.status(400).json({
      success: false,
      message: "corrected_count is required"
    });
  }

  loadBatch(batch_id, (err, batch) => {
    if (err) {
      if (err.message === "Batch not found") {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      return handleDbError(res, "Failed to fetch batch", err);
    }

    db.run(
      `
        INSERT INTO piece_count_corrections
        (batch_id, old_count, corrected_count, correction_reason, corrected_by)
        VALUES (?, ?, ?, ?, ?)
      `,
      [batch_id, batch.actual_count, correctedCount, correction_reason || null, corrected_by || null],
      (correctionErr) => {
        if (correctionErr) {
          return handleDbError(res, "Failed to save correction", correctionErr);
        }

        refreshBatchState(batch_id, correctedCount, (updateErr, updatedBatch) => {
          if (updateErr) {
            return handleDbError(res, "Failed to update corrected count", updateErr);
          }

          return res.json({
            success: true,
            message: "Piece count corrected successfully",
            data: updatedBatch
          });
        });
      }
    );
  });
}

function getBatchReadings(req, res) {
  const { batch_id } = req.params;

  db.all(
    `
      SELECT * FROM piece_count_readings
      WHERE batch_id = ?
      ORDER BY created_at DESC
    `,
    [batch_id],
    (err, rows) => {
      if (err) {
        return handleDbError(res, "Failed to fetch readings", err);
      }

      return res.json({
        success: true,
        data: rows
      });
    }
  );
}

function getActivePieceAlerts(req, res) {
  db.all(
    `
      SELECT * FROM piece_count_alerts
      WHERE status = 'Active'
      ORDER BY created_at DESC
    `,
    [],
    (err, rows) => {
      if (err) {
        return handleDbError(res, "Failed to fetch piece count alerts", err);
      }

      return res.json({
        success: true,
        data: rows
      });
    }
  );
}

function resolvePieceAlert(req, res) {
  const { id } = req.params;

  db.run(
    `
      UPDATE piece_count_alerts
      SET status = 'Resolved',
          resolved_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    [id],
    function (err) {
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
        message: "Piece count alert resolved successfully"
      });
    }
  );
}

function getPieceDashboardSummary(req, res) {
  const summaryQuery = `
    SELECT
      COUNT(*) AS total_batches,
      SUM(actual_count) AS total_pieces_counted,
      SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_batches,
      SUM(CASE WHEN status = 'Shortage' THEN 1 ELSE 0 END) AS shortage_batches,
      SUM(CASE WHEN status = 'Excess Count' THEN 1 ELSE 0 END) AS excess_batches,
      AVG(accuracy_percentage) AS average_accuracy
    FROM piece_batches
  `;

  const alertQuery = `
    SELECT COUNT(*) AS active_alerts
    FROM piece_count_alerts
    WHERE status = 'Active'
  `;

  db.get(summaryQuery, [], (err, summary) => {
    if (err) {
      return handleDbError(res, "Failed to fetch piece dashboard summary", err);
    }

    db.get(alertQuery, [], (alertErr, alertData) => {
      if (alertErr) {
        return handleDbError(res, "Failed to fetch piece alert summary", alertErr);
      }

      return res.json({
        success: true,
        data: {
          total_batches: summary.total_batches || 0,
          total_pieces_counted: summary.total_pieces_counted || 0,
          completed_batches: summary.completed_batches || 0,
          shortage_batches: summary.shortage_batches || 0,
          excess_batches: summary.excess_batches || 0,
          active_alerts: alertData.active_alerts || 0,
          average_accuracy: Number((summary.average_accuracy || 0).toFixed(2))
        }
      });
    });
  });
}

function createBatchReport(req, res) {
  const { batch_id } = req.params;

  loadBatch(batch_id, (err, batch) => {
    if (err) {
      if (err.message === "Batch not found") {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      return handleDbError(res, "Failed to fetch batch", err);
    }

    db.all(
      `SELECT COUNT(*) AS total_readings FROM piece_count_readings WHERE batch_id = ?`,
      [batch_id],
      (readingsErr, readingsRows) => {
        if (readingsErr) {
          return handleDbError(res, "Failed to build batch report", readingsErr);
        }

        db.get(
          `SELECT COUNT(*) AS active_alerts FROM piece_count_alerts WHERE batch_id = ? AND status = 'Active'`,
          [batch_id],
          (alertsErr, alertRow) => {
            if (alertsErr) {
              return handleDbError(res, "Failed to build batch report", alertsErr);
            }

            const analysis = analyzePieceBatch(batch);
            const report = buildBatchReport(
              {
                ...batch,
                ...analysis
              },
              {
                total_readings: readingsRows[0].total_readings || 0,
                active_alerts: alertRow.active_alerts || 0,
                verified_at: new Date().toISOString()
              }
            );

            const insertReportQuery = `
              INSERT INTO piece_count_reports
              (
                batch_id, process_id, product_type, section_size, length, grade,
                line_id, machine_id, shift, operator_name, expected_count,
                actual_count, difference, accuracy_percentage, status, severity, alert_message,
                total_readings, active_alerts
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            db.run(
              insertReportQuery,
              [
                report.batch_id,
                report.process_id,
                report.product_type,
                report.section_size,
                report.length,
                report.grade,
                report.line_id,
                report.machine_id,
                report.shift,
                report.operator_name,
                report.expected_count,
                report.actual_count,
                report.difference,
                report.accuracy_percentage,
                report.status,
                report.severity,
                report.alert_message,
                report.total_readings,
                report.active_alerts
              ],
              function (reportErr) {
                if (reportErr) {
                  return handleDbError(res, "Failed to store batch report", reportErr);
                }

                return res.status(201).json({
                  success: true,
                  message: "Batch report generated successfully",
                  data: {
                    report_id: this.lastID,
                    ...report
                  }
                });
              }
            );
          }
        );
      }
    );
  });
}

function getBatchReports(req, res) {
  const { batch_id } = req.params;

  db.all(
    `
      SELECT * FROM piece_count_reports
      WHERE batch_id = ?
      ORDER BY created_at DESC
    `,
    [batch_id],
    (err, rows) => {
      if (err) {
        return handleDbError(res, "Failed to fetch batch reports", err);
      }

      return res.json({
        success: true,
        data: rows
      });
    }
  );
}

module.exports = {
  createBatch,
  getAllBatches,
  getBatchById,
  incrementCount,
  decrementCount,
  verifyBatch,
  addSensorReading,
  simulatePieceReading,
  correctCount,
  getBatchReadings,
  getActivePieceAlerts,
  resolvePieceAlert,
  getPieceDashboardSummary,
  createBatchReport,
  getBatchReports
};
