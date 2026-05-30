const fs = require("fs");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

// Open database
const dbPath = path.join(__dirname, "src/database/smartsteelops.db");
const db = new sqlite3.Database(dbPath);

// Read schema
const schemaPath = path.join(__dirname, "src/database/schema.sql");
const schema = fs.readFileSync(schemaPath, "utf8");

// Execute schema
db.exec(schema, (err) => {
  if (err) {
    console.error("Error creating tables:", err.message);
    process.exit(1);
  }

  console.log("✓ Database tables created successfully");

  // Verify slag tables exist
  db.all(
    `
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name LIKE 'slag%' OR name = 'plc_signals'
    `,
    [],
    (err, rows) => {
      if (err) {
        console.error("Error checking slag tables:", err.message);
        process.exit(1);
      }

      console.log("\n✓ Slag tables created:");
      rows.forEach((row) => {
        console.log(`  - ${row.name}`);
      });

      console.log("\n✓ Slag Detection & Control Backend module initialized successfully");
      db.close();
    }
  );
});
