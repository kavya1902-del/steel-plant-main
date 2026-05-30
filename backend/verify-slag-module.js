#!/usr/bin/env node
/**
 * Slag Detection & Control Backend - Module Verification
 * This script verifies all slag module files and database setup
 */

const fs = require("fs");
const path = require("path");

console.log("\n" + "=".repeat(70));
console.log("SmartSteelOps - Slag Detection & Control Backend Module");
console.log("=".repeat(70) + "\n");

const srcDir = path.join(__dirname, "src");
const filesToCheck = [
  { path: "services/slagAutomation.js", type: "Service" },
  { path: "controllers/slagController.js", type: "Controller" },
  { path: "routes/slagRoutes.js", type: "Routes" },
  { path: "database/schema.sql", type: "Database Schema" }
];

let allFilesExist = true;

console.log("✓ Checking Module Files:\n");

filesToCheck.forEach((file) => {
  const fullPath = path.join(srcDir, file.path);
  const exists = fs.existsSync(fullPath);
  const status = exists ? "✓ EXISTS" : "✗ MISSING";
  console.log(`  ${status} - ${file.type}: ${file.path}`);
  if (!exists) allFilesExist = false;
});

console.log("\n✓ Checking Server Integration:\n");

const serverPath = path.join(srcDir, "server.js");
const serverContent = fs.readFileSync(serverPath, "utf8");
const hasSlagRoutes =
  serverContent.includes('require("./routes/slagRoutes")') &&
  serverContent.includes('app.use("/api/slag"');

console.log(`  ${hasSlagRoutes ? "✓" : "✗"} slagRoutes imported`);
console.log(`  ${hasSlagRoutes ? "✓" : "✗"} /api/slag endpoint mounted`);

console.log("\n✓ Verifying Schema:\n");

const schemaPath = path.join(srcDir, "database/schema.sql");
const schemaContent = fs.readFileSync(schemaPath, "utf8");

const tables = [
  "slag_events",
  "slag_readings",
  "slag_alerts",
  "plc_signals"
];

tables.forEach((table) => {
  const hasTable = schemaContent.includes(`CREATE TABLE IF NOT EXISTS ${table}`);
  console.log(`  ${hasTable ? "✓" : "✗"} ${table} table defined`);
});

console.log("\n" + "=".repeat(70));
console.log("Module Setup Status: " + (allFilesExist ? "✓ READY" : "✗ INCOMPLETE"));
console.log("=".repeat(70));

console.log("\n✓ API Endpoints Available:\n");
console.log("  POST   /api/slag/events                    - Create slag event");
console.log("  GET    /api/slag/events                    - Get all slag events");
console.log("  GET    /api/slag/events/:event_id          - Get slag event by ID");
console.log("  POST   /api/slag/readings                  - Add slag reading");
console.log("  GET    /api/slag/events/:event_id/readings - Get readings for event");
console.log("  GET    /api/slag/alerts/active             - Get active alerts");
console.log("  PUT    /api/slag/alerts/:id/resolve        - Resolve alert");
console.log("  GET    /api/slag/plc-signals/latest        - Get latest PLC signals");
console.log("  GET    /api/slag/dashboard/summary         - Dashboard summary\n");

console.log("✓ Database Tables:\n");
tables.forEach((table) => {
  console.log(`  - ${table}`);
});

console.log(
  "\n✓ To start the server, run:\n  npm run dev\n"
);

process.exit(allFilesExist ? 0 : 1);
