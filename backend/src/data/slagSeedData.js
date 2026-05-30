const slagSeedData = [
  {
    event_id: "SE-2001",
    process_id: "PR-3001",
    furnace_id: "BOF-1",
    heat_id: "H-2026-001",
    tap_id: "TAP-01",
    process_area: "Steel Melt Shop",
    slag_percentage: 12,
    confidence_score: 92,
    stream_temperature: 1580,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 1"
  },
  {
    event_id: "SE-2002",
    process_id: "PR-3001",
    furnace_id: "BOF-2",
    heat_id: "H-2026-002",
    tap_id: "TAP-02",
    process_area: "Steel Melt Shop",
    slag_percentage: 28,
    confidence_score: 85,
    stream_temperature: 1575,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 1"
  },
  {
    event_id: "SE-2003",
    process_id: "PR-3002",
    furnace_id: "BOF-3",
    heat_id: "H-2026-003",
    tap_id: "TAP-03",
    process_area: "Steel Melt Shop",
    slag_percentage: 42,
    confidence_score: 91,
    stream_temperature: 1560,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 2"
  },
  {
    event_id: "SE-2004",
    process_id: "PR-3002",
    furnace_id: "BOF-4",
    heat_id: "H-2026-004",
    tap_id: "TAP-04",
    process_area: "Steel Melt Shop",
    slag_percentage: 58,
    confidence_score: 95,
    stream_temperature: 1555,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 2"
  },
  {
    event_id: "SE-2005",
    process_id: "PR-3003",
    furnace_id: "BOF-1",
    heat_id: "H-2026-005",
    tap_id: "TAP-05",
    process_area: "Steel Melt Shop",
    slag_percentage: 18,
    confidence_score: 88,
    stream_temperature: 1585,
    detection_method: "Thermal Camera Simulation",
    operator_name: "Operator 3"
  }
];

module.exports = {
  slagSeedData
};
