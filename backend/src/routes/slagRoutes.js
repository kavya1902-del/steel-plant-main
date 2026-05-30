const express = require("express");
const router = express.Router();

const {
  createSlagEvent,
  getAllSlagEvents,
  getSlagEventById,
  addSlagReading,
  getSlagReadings,
  getActiveSlagAlerts,
  resolveSlagAlert,
  getLatestPlcSignals,
  getSlagDashboardSummary
} = require("../controllers/slagController");

router.post("/events", createSlagEvent);

router.get("/events", getAllSlagEvents);

router.get("/dashboard/summary", getSlagDashboardSummary);

router.get("/alerts/active", getActiveSlagAlerts);

router.put("/alerts/:id/resolve", resolveSlagAlert);

router.get("/plc-signals/latest", getLatestPlcSignals);

router.post("/readings", addSlagReading);

router.get("/events/:event_id", getSlagEventById);

router.get("/events/:event_id/readings", getSlagReadings);

module.exports = router;
