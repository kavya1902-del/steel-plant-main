const pieceCountMockProfiles = {
  default: {
    detected_count: 1,
    confidence_score: 0.92,
    crossing_direction: "FORWARD"
  },
  camera: {
    detected_count: 1,
    confidence_score: 0.97,
    crossing_direction: "FORWARD"
  },
  sensor: {
    detected_count: 1,
    confidence_score: 0.95,
    crossing_direction: "FORWARD"
  },
  manual: {
    detected_count: 1,
    confidence_score: null,
    crossing_direction: null
  }
};

const pieceCountDemoEvents = [
  {
    signal_type: "PHOTOELECTRIC_SENSOR",
    sensor_id: "PE-SENSOR-01",
    detected_count: 1
  },
  {
    signal_type: "CAMERA_AI",
    camera_id: "CAM-01",
    frame_id: "FRAME-1001",
    object_id: "OBJ-1",
    detected_count: 1
  },
  {
    signal_type: "MANUAL_BUTTON"
  }
];

module.exports = {
  pieceCountMockProfiles,
  pieceCountDemoEvents
};
