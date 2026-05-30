const sqlite3 = require("sqlite3").verbose();
const path = require("path");
require("dotenv").config();

const dbPath = process.env.DB_PATH || "./src/database/smartsteelops.db";

const resolvedPath = path.resolve(dbPath);

const db = new sqlite3.Database(resolvedPath, (err) => {
  if (err) {
    console.error("Database connection failed:", err.message);
  } else {
    console.log("SQLite database connected:", resolvedPath);
  }
});

module.exports = db;
