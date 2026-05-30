/**
 * Mock Slag Data Generator
 * Generates realistic slag detection readings for testing
 */

function generateMockSlagReading(eventId, options = {}) {
  const {
    furnace_id = "BOF-1",
    heat_id = "H-2026-001",
    tap_id = "TAP-01",
    camera_id = "CAM-01",
    frame_id = `FRAME-${Date.now()}`,
    min_slag = 5,
    max_slag = 65,
    trend = "random" // 'increasing', 'decreasing', 'stable', 'random'
  } = options;

  let slag_percentage;

  switch (trend) {
    case "increasing":
      slag_percentage = min_slag + Math.random() * (max_slag - min_slag) * 0.7;
      break;
    case "decreasing":
      slag_percentage = max_slag - Math.random() * (max_slag - min_slag) * 0.7;
      break;
    case "stable":
      slag_percentage = (min_slag + max_slag) / 2 + (Math.random() - 0.5) * 5;
      break;
    default:
      slag_percentage = min_slag + Math.random() * (max_slag - min_slag);
  }

  slag_percentage = Math.max(min_slag, Math.min(max_slag, slag_percentage));

  return {
    event_id: eventId,
    furnace_id,
    heat_id,
    tap_id,
    camera_id,
    frame_id,
    slag_percentage: Number(slag_percentage.toFixed(2)),
    steel_percentage: Number((100 - slag_percentage).toFixed(2)),
    confidence_score: 80 + Math.random() * 20,
    stream_temperature: 1555 + Math.random() * 40,
    detection_method: "IR_CAMERA"
  };
}

/**
 * Generate series of readings simulating a tapping operation
 */
function generateTappingSeries(eventId, options = {}) {
  const { count = 5, ...readingOptions } = options;
  const readings = [];

  for (let i = 0; i < count; i++) {
    readings.push(
      generateMockSlagReading(eventId, {
        ...readingOptions,
        frame_id: `FRAME-${eventId}-${i + 1}`
      })
    );
  }

  return readings;
}

/**
 * Predefined test scenarios
 */
const testScenarios = {
  normal_tapping: {
    event_id: "SE-TEST-NORMAL",
    furnace_id: "BOF-1",
    heat_id: "H-TEST-001",
    tap_id: "TAP-01",
    slag_percentage: 12,
    confidence_score: 92,
    stream_temperature: 1580,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 1"
  },

  warning_level: {
    event_id: "SE-TEST-WARNING",
    furnace_id: "BOF-2",
    heat_id: "H-TEST-002",
    tap_id: "TAP-02",
    slag_percentage: 28,
    confidence_score: 85,
    stream_temperature: 1575,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 1"
  },

  slag_detected: {
    event_id: "SE-TEST-DETECTED",
    furnace_id: "BOF-3",
    heat_id: "H-TEST-003",
    tap_id: "TAP-03",
    slag_percentage: 42,
    confidence_score: 91,
    stream_temperature: 1560,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 2"
  },

  critical_slag: {
    event_id: "SE-TEST-CRITICAL",
    furnace_id: "BOF-4",
    heat_id: "H-TEST-004",
    tap_id: "TAP-04",
    slag_percentage: 58,
    confidence_score: 95,
    stream_temperature: 1555,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 2"
  }
};

module.exports = {
  generateMockSlagReading,
  generateTappingSeries,
  testScenarios
};
