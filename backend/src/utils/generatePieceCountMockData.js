const {
  pieceCountMockProfiles,
  pieceCountDemoEvents
} = require("../data/pieceCountMockData");

function pickProfile(signalType) {
  if (!signalType) {
    return pieceCountMockProfiles.default;
  }

  const normalizedSignalType = String(signalType).toLowerCase();

  if (normalizedSignalType.includes("camera")) {
    return pieceCountMockProfiles.camera;
  }

  if (normalizedSignalType.includes("sensor")) {
    return pieceCountMockProfiles.sensor;
  }

  if (normalizedSignalType.includes("manual")) {
    return pieceCountMockProfiles.manual;
  }

  return pieceCountMockProfiles.default;
}

function generateMockPieceCountReading(batchId, overrides = {}) {
  const profile = pickProfile(overrides.signal_type);

  return {
    batch_id: batchId,
    process_id: overrides.process_id || null,
    line_id: overrides.line_id || null,
    machine_id: overrides.machine_id || null,
    sensor_id: overrides.sensor_id || null,
    camera_id: overrides.camera_id || null,
    frame_id: overrides.frame_id || null,
    object_id: overrides.object_id || null,
    signal_type: overrides.signal_type || "SENSOR",
    detected_count:
      overrides.detected_count !== undefined
        ? Number(overrides.detected_count)
        : profile.detected_count,
    confidence_score:
      overrides.confidence_score !== undefined
        ? overrides.confidence_score
        : profile.confidence_score,
    crossing_direction:
      overrides.crossing_direction !== undefined
        ? overrides.crossing_direction
        : profile.crossing_direction
  };
}

module.exports = {
  generateMockPieceCountReading,
  pieceCountDemoEvents
};
