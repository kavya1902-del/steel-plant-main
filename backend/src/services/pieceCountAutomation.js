function analyzePieceBatch(batch) {
  const expected = Number(batch.expected_count);
  const actual = Number(batch.actual_count);

  const difference = actual - expected;

  let status = "In Progress";
  let severity = "Low";
  let alert_message = "Counting in progress";

  if (expected <= 0) {
    status = "Invalid";
    severity = "High";
    alert_message = "Expected count must be greater than zero";
  } else if (actual === expected) {
    status = "Completed";
    severity = "Low";
    alert_message = "Batch count matched successfully";
  } else if (actual < expected) {
    status = "Shortage";
    severity = "High";
    alert_message = `${Math.abs(difference)} pieces less than expected count`;
  } else if (actual > expected) {
    status = "Excess Count";
    severity = "Medium";
    alert_message = `${difference} extra pieces counted`;
  }

  const accuracy_percentage =
    expected > 0 ? Number(((actual / expected) * 100).toFixed(2)) : 0;

  return {
    difference,
    accuracy_percentage,
    status,
    severity,
    alert_message
  };
}

function shouldCreateMismatchAlert(status) {
  return status === "Shortage" || status === "Excess Count";
}

function buildBatchReport(batch, extraDetails = {}) {
  return {
    batch_id: batch.batch_id,
    process_id: batch.process_id,
    product_type: batch.product_type,
    section_size: batch.section_size,
    length: batch.length,
    grade: batch.grade,
    line_id: batch.line_id,
    machine_id: batch.machine_id,
    shift: batch.shift,
    operator_name: batch.operator_name,
    expected_count: batch.expected_count,
    actual_count: batch.actual_count,
    difference: batch.difference,
    accuracy_percentage: batch.accuracy_percentage,
    status: batch.status,
    severity: batch.severity,
    alert_message: batch.alert_message,
    total_readings: extraDetails.total_readings || 0,
    active_alerts: extraDetails.active_alerts || 0,
    verified_at: extraDetails.verified_at || new Date().toISOString()
  };
}

module.exports = {
  analyzePieceBatch,
  shouldCreateMismatchAlert,
  buildBatchReport
};
