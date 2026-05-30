# Slag Module - Mock Data Documentation

## 📁 Mock Data Files

The slag module includes two mock data files in the `src/data/` folder:

### 1. **slagSeedData.js** (Seed Data for Database Initialization)
Initial sample data that gets loaded into the database when `npm run init-db` is executed.

**5 Default Slag Events:**
```
SE-2001: Normal (12% slag)       - BOF-1, Heat H-2026-001
SE-2002: Warning (28% slag)      - BOF-2, Heat H-2026-002
SE-2003: Slag Detected (42%)     - BOF-3, Heat H-2026-003
SE-2004: Critical (58% slag)     - BOF-4, Heat H-2026-004
SE-2005: Normal (18% slag)       - BOF-1, Heat H-2026-005
```

### 2. **mockSlagData.js** (Runtime Mock Data Generator)
Utility functions to generate realistic slag readings for testing at runtime.

**Functions:**
- `generateMockSlagReading(eventId, options)` - Single mock reading
- `generateTappingSeries(eventId, options)` - Series of readings
- `testScenarios` - Predefined test data objects

---

## 🗂️ slagSeedData.js - Initial Database Population

When you run `npm run init-db`, these 5 slag events are automatically inserted:

### Event 1: Normal Tapping (SE-2001)
```javascript
{
  event_id: "SE-2001",
  process_id: "PR-3001",
  furnace_id: "BOF-1",
  heat_id: "H-2026-001",
  tap_id: "TAP-01",
  slag_percentage: 12,           // Normal status
  confidence_score: 92,
  stream_temperature: 1580,
  operator_name: "Operator 1"
}
```
**Result in Database:**
- Status: "Normal"
- Severity: "Low"
- PLC Signal: "NO_SIGNAL"
- No alerts generated

### Event 2: Warning Level (SE-2002)
```javascript
{
  event_id: "SE-2002",
  furnace_id: "BOF-2",
  heat_id: "H-2026-002",
  slag_percentage: 28,           // Warning status
  confidence_score: 85,
  stream_temperature: 1575,
  operator_name: "Operator 1"
}
```
**Result in Database:**
- Status: "Warning"
- Severity: "Medium"
- PLC Signal: "WARNING_SIGNAL"
- Alert created in slag_alerts

### Event 3: Slag Detected (SE-2003)
```javascript
{
  event_id: "SE-2003",
  furnace_id: "BOF-3",
  heat_id: "H-2026-003",
  slag_percentage: 42,           // Slag Detected status
  confidence_score: 91,
  stream_temperature: 1560,
  operator_name: "Operator 2"
}
```
**Result in Database:**
- Status: "Slag Detected"
- Severity: "High"
- PLC Signal: "SLAG_ALERT_SIGNAL"
- Alert created in slag_alerts

### Event 4: Critical Slag (SE-2004)
```javascript
{
  event_id: "SE-2004",
  furnace_id: "BOF-4",
  heat_id: "H-2026-004",
  slag_percentage: 58,           // Critical status
  confidence_score: 95,
  stream_temperature: 1555,
  operator_name: "Operator 2"
}
```
**Result in Database:**
- Status: "Critical Slag Carryover"
- Severity: "Critical"
- PLC Signal: "STOP_TAPPING_SIGNAL"
- Alert created in slag_alerts

### Event 5: Normal Tapping (SE-2005)
```javascript
{
  event_id: "SE-2005",
  furnace_id: "BOF-1",
  heat_id: "H-2026-005",
  slag_percentage: 18,           // Normal status
  confidence_score: 88,
  stream_temperature: 1585,
  operator_name: "Operator 3"
}
```
**Result in Database:**
- Status: "Normal"
- Severity: "Low"
- PLC Signal: "NO_SIGNAL"
- No alerts generated

---

## 🎯 mockSlagData.js - Runtime Mock Data Generation

### Function 1: generateMockSlagReading()

Generate a single realistic slag reading with trend control.

**Usage:**
```javascript
const { generateMockSlagReading } = require("./src/data/mockSlagData");

// Generate random reading
const reading = generateMockSlagReading("SE-TEST-001");

// Generate reading with specific furnace
const reading = generateMockSlagReading("SE-TEST-001", {
  furnace_id: "BOF-2",
  heat_id: "H-2026-002",
  min_slag: 10,
  max_slag: 50,
  trend: "increasing"
});
```

**Options:**
- `furnace_id` - Default: "BOF-1"
- `heat_id` - Default: "H-2026-001"
- `tap_id` - Default: "TAP-01"
- `camera_id` - Default: "CAM-01"
- `frame_id` - Generated automatically
- `min_slag` - Minimum slag percentage (default: 5)
- `max_slag` - Maximum slag percentage (default: 65)
- `trend` - "increasing", "decreasing", "stable", "random"

**Returns:**
```javascript
{
  event_id: "SE-TEST-001",
  furnace_id: "BOF-1",
  heat_id: "H-2026-001",
  tap_id: "TAP-01",
  camera_id: "CAM-01",
  frame_id: "FRAME-1234567890",
  slag_percentage: 28.45,        // Random value
  steel_percentage: 71.55,
  confidence_score: 92.15,       // 80-100 range
  stream_temperature: 1568.75,   // 1555-1595 range
  detection_method: "IR_CAMERA"
}
```

### Function 2: generateTappingSeries()

Generate multiple readings simulating a complete tapping operation.

**Usage:**
```javascript
// Generate 5 readings with increasing slag trend
const series = generateTappingSeries("SE-TEST-001", {
  count: 5,
  furnace_id: "BOF-3",
  min_slag: 5,
  max_slag: 60,
  trend: "increasing"
});

// Generate series with decreasing slag
const series = generateTappingSeries("SE-TEST-002", {
  count: 10,
  trend: "decreasing"
});
```

**Parameters:**
- `eventId` - Base event ID
- `count` - Number of readings to generate (default: 5)
- Other options same as generateMockSlagReading()

**Returns:**
```javascript
[
  { reading_1 with frame_id: "FRAME-SE-TEST-001-1" },
  { reading_2 with frame_id: "FRAME-SE-TEST-001-2" },
  { reading_3 with frame_id: "FRAME-SE-TEST-001-3" },
  ...
]
```

### Object 3: testScenarios

Predefined test data objects matching common slag scenarios.

**Available Scenarios:**
```javascript
const { testScenarios } = require("./src/data/mockSlagData");

// Normal tapping - should result in Normal status
testScenarios.normal_tapping
// {
//   event_id: "SE-TEST-NORMAL",
//   slag_percentage: 12,
//   confidence_score: 92,
//   status: "Normal"
// }

// Warning level - should trigger Warning
testScenarios.warning_level
// {
//   event_id: "SE-TEST-WARNING",
//   slag_percentage: 28,
//   confidence_score: 85,
//   status: "Warning"
// }

// Slag detected - should trigger alert
testScenarios.slag_detected
// {
//   event_id: "SE-TEST-DETECTED",
//   slag_percentage: 42,
//   confidence_score: 91,
//   status: "Slag Detected"
// }

// Critical slag - should trigger STOP_TAPPING_SIGNAL
testScenarios.critical_slag
// {
//   event_id: "SE-TEST-CRITICAL",
//   slag_percentage: 58,
//   confidence_score: 95,
//   status: "Critical"
// }
```

---

## 🧪 How to Use Mock Data

### 1. Initialize Database with Seed Data
```bash
npm run init-db
```

This inserts the 5 default slag events. You can then:
```bash
npm run dev
# GET http://localhost:5000/api/slag/events
```

Returns all 5 seed events with calculated status/severity/alerts.

### 2. Generate Test Readings at Runtime

In your test file or API call:

```javascript
const { generateMockSlagReading, testScenarios } = require("./src/data/mockSlagData");

// Test normal operation
const reading1 = generateMockSlagReading("SE-RUNTIME-001", {
  furnace_id: "BOF-1",
  trend: "stable"
});

// Test warning scenario
const reading2 = testScenarios.warning_level;

// Send to API
POST /api/slag/events
Body: reading2

// Or add as reading
POST /api/slag/readings
Body: reading1
```

### 3. Simulate Tapping Series

```javascript
const { generateTappingSeries } = require("./src/data/mockSlagData");

// Simulate a critical slag development
const series = generateTappingSeries("SE-CRITICAL-SIM", {
  count: 8,
  furnace_id: "BOF-2",
  min_slag: 5,
  max_slag: 55,
  trend: "increasing"  // Slag builds up over time
});

// Send each reading
series.forEach(reading => {
  // POST /api/slag/readings
  // Body: reading
});
```

---

## 📊 Data Characteristics

### Slag Percentage Ranges
- **Normal**: 0-19%
- **Warning**: 20-34%
- **Slag Detected**: 35-49% (requires confidence ≥80%)
- **Critical**: 50-100% (requires confidence ≥80%)

### Confidence Score
- Always 80-100 range for realistic thermal camera readings
- Higher confidence = more reliable detection

### Temperature
- Range: 1555-1595°C (realistic molten steel)
- Correlates with slag level in real scenarios

### Furnace IDs
- BOF-1 through BOF-4 (Basic Oxygen Furnace)
- Each furnace can have multiple heats

### Heat IDs
- Format: H-2026-001, H-2026-002, etc.
- Unique per tapping operation

---

## 🔄 Database Initialization Flow

When `npm run init-db` runs:

```
1. Read schema.sql
2. Create all tables
3. Insert conveyors seed data
4. Insert piece_batches seed data
5. For each slag event in slagSeedData:
   ├─ Analyze slag percentage
   ├─ Calculate status/severity
   ├─ Generate PLC signal
   ├─ Insert into slag_events
   ├─ If Warning/Detected/Critical:
   │  ├─ Create alert in slag_alerts
   │  └─ Create signal in plc_signals
   └─ Output: "Default slag event data inserted"
```

**Result:**
- 5 slag events in slag_events table
- 3 alerts in slag_alerts table (Events 2, 3, 4)
- 3 signals in plc_signals table (Events 2, 3, 4)
- Event 1, 5 = Normal (no alerts)

---

## 📝 Integration with Existing Modules

Similar to:
- **conveyorsSeedData.js** - 5 conveyor units
- **pieceCountSeedData.js** - 2 production batches

Slag seed data provides:
- **slagSeedData.js** - 5 slag events covering all statuses

All seed data loaded together during `npm run init-db`.

---

## ✅ Verification

After initialization, verify data with:

```bash
# Get all events
GET /api/slag/events

# Should return array with 5 events (SE-2001 to SE-2005)

# Get dashboard summary
GET /api/slag/dashboard/summary

# Should show:
# - total_events: 5
# - normal_events: 2 (SE-2001, SE-2005)
# - warning_events: 1 (SE-2002)
# - slag_detected_events: 1 (SE-2003)
# - critical_events: 1 (SE-2004)
# - active_alerts: 3
# - average_slag_percentage: 31.6
```

---

## 🎯 Test Scenarios Using Mock Data

### Scenario 1: Test Normal Event
Use `testScenarios.normal_tapping`
Expected: No alerts, Status = Normal

### Scenario 2: Test Warning Event
Use `testScenarios.warning_level`
Expected: Alert generated, Status = Warning

### Scenario 3: Test Slag Detection
Use `testScenarios.slag_detected`
Expected: High severity alert, Status = Slag Detected

### Scenario 4: Test Critical Event
Use `testScenarios.critical_slag`
Expected: Critical alert with STOP signal

### Scenario 5: Test Real-Time Series
Use `generateTappingSeries()` with "increasing" trend
Expected: Multiple readings showing slug building up

---

**All mock data is ready for testing!**
