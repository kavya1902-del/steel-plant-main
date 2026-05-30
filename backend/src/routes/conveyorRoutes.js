const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/conveyorController");

router.get("/", getAllConveyors);

router.post("/", addConveyor);

router.get("/dashboard/summary", getDashboardSummary);

router.get("/alerts/active", getActiveAlerts);

router.put("/alerts/:id/resolve", resolveAlert);

router.post("/readings", addConveyorReading);

router.post("/simulate/all", simulateAllConveyors);

router.get("/:conveyor_id", getConveyorById);

router.get("/:conveyor_id/readings", getConveyorReadings);

router.get("/:conveyor_id/trend", getHealthTrend);

router.post("/:conveyor_id/simulate", simulateConveyorReading);

module.exports = router;
