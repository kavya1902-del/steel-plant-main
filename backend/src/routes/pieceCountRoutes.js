const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/pieceCountController");

router.get("/dashboard/summary", getPieceDashboardSummary);

router.get("/alerts/active", getActivePieceAlerts);
router.put("/alerts/:id/resolve", resolvePieceAlert);

router.post("/batches", createBatch);
router.get("/batches", getAllBatches);
router.get("/batches/:batch_id", getBatchById);
router.put("/batches/:batch_id/increment", incrementCount);
router.put("/batches/:batch_id/decrement", decrementCount);
router.put("/batches/:batch_id/verify", verifyBatch);
router.put("/batches/:batch_id/correct", correctCount);
router.post("/batches/:batch_id/simulate", simulatePieceReading);
router.get("/batches/:batch_id/readings", getBatchReadings);
router.post("/batches/:batch_id/report", createBatchReport);
router.get("/batches/:batch_id/reports", getBatchReports);

router.post("/readings", addSensorReading);

module.exports = router;
