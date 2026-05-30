# SmartSteelOps: Quick Fix Guide
## Immediate Improvements (Can Do This Week)

---

## 1. ADD INPUT VALIDATION (1-2 hours)
### Why: Prevent garbage data, security vulnerability

**Before:**
```javascript
// conveyorController.js - NO VALIDATION
function recordReading(req, res) {
  const { conveyor_id, vibration, temperature, load, speed } = req.body;
  // Accept anything ❌
  db.run("INSERT INTO conveyor_readings ...", [conveyor_id, vibration, ...]);
}
```

**After:**
```javascript
const { body, validationResult } = require('express-validator');

function validateConveyorReading() {
  return [
    body('conveyor_id').isString().notEmpty(),
    body('vibration').isFloat({ min: 0, max: 100 }),
    body('temperature').isFloat({ min: 0, max: 100 }),
    body('load').isFloat({ min: 0, max: 100 }),
    body('speed').isFloat({ min: 0, max: 100 }),
  ];
}

function recordReading(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  
  const { conveyor_id, vibration, temperature, load, speed } = req.body;
  db.run("INSERT INTO conveyor_readings ...", [conveyor_id, vibration, ...]);
}

// In routes file:
router.post('/readings', validateConveyorReading(), conveyorController.recordReading);
```

**File:** `src/middleware/validators.js`

---

## 2. ADD RATE LIMITING (1 hour)
### Why: Prevent DoS attacks, prevent test scripts from breaking database

**Before:**
```javascript
// Anyone can send 10,000 requests/second ❌
const app = express();
app.use(express.json());
app.use('/api/conveyor', conveyorRoutes);
```

**After:**
```javascript
const rateLimit = require('express-rate-limit');
const app = express();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

const sensorLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 1000, // sensors can send more frequently
});

app.use(express.json());
app.use('/api/conveyor', limiter, conveyorRoutes);
app.use('/api/conveyor/readings', sensorLimiter, conveyorRoutes);
app.use('/api/slag', limiter, slagRoutes);
app.use('/api/pieces', limiter, pieceRoutes);
```

**Install:** `npm install express-rate-limit`

---

## 3. ADD ERROR LOGGING (2-3 hours)
### Why: Know when things break, production issues invisible now

**Before:**
```javascript
// No logging, errors disappear ❌
function recordReading(req, res) {
  db.run("INSERT INTO conveyor_readings ...", (err) => {
    if (err) {
      // What error? Nobody knows ❌
      res.status(500).json({ success: false, error: 'Database error' });
    }
  });
}
```

**After:**
```javascript
const logger = require('../utils/logger');

function recordReading(req, res) {
  db.run("INSERT INTO conveyor_readings ...", (err) => {
    if (err) {
      logger.error('Failed to insert reading', {
        conveyor_id: req.body.conveyor_id,
        error: err.message,
        stack: err.stack,
        timestamp: new Date().toISOString()
      });
      res.status(500).json({ success: false, error: 'Database error' });
    } else {
      logger.info('Reading recorded', { conveyor_id: req.body.conveyor_id });
      res.json({ success: true, message: 'Reading recorded' });
    }
  });
}
```

**Create file:** `src/utils/logger.js`
```javascript
const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

const logger = {
  error: (message, data) => {
    const logEntry = JSON.stringify({
      level: 'ERROR',
      timestamp: new Date().toISOString(),
      message,
      data
    });
    console.error(logEntry);
    fs.appendFileSync(path.join(logDir, 'error.log'), logEntry + '\n');
  },
  
  info: (message, data) => {
    const logEntry = JSON.stringify({
      level: 'INFO',
      timestamp: new Date().toISOString(),
      message,
      data
    });
    console.log(logEntry);
    fs.appendFileSync(path.join(logDir, 'info.log'), logEntry + '\n');
  }
};

module.exports = logger;
```

---

## 4. ADD HEALTH CHECK ENDPOINT (30 minutes)
### Why: Kubernetes/monitoring tools need to check if app is alive

**Create file:** `src/controllers/healthController.js`
```javascript
const db = require('../config/db');

function getHealth(req, res) {
  // Check if database is accessible
  db.get("SELECT 1", (err) => {
    if (err) {
      return res.status(503).json({
        status: 'UNHEALTHY',
        timestamp: new Date().toISOString(),
        database: 'DOWN',
        error: err.message
      });
    }
    
    res.status(200).json({
      status: 'HEALTHY',
      timestamp: new Date().toISOString(),
      database: 'UP',
      uptime: process.uptime(),
      memory: process.memoryUsage()
    });
  });
}

module.exports = { getHealth };
```

**Add to routes:** `src/server.js`
```javascript
const healthController = require('./controllers/healthController');
app.get('/health', healthController.getHealth);
app.get('/ready', healthController.getHealth); // Kubernetes liveness probe
```

---

## 5. ADD DATABASE CONNECTION ERROR HANDLING (1 hour)
### Why: Database goes down, app should gracefully handle it

**Before:**
```javascript
// If database goes down, app crashes ❌
const db = new sqlite3.Database('./database.db', (err) => {
  if (err) {
    console.log('Database error:', err);
  }
});
```

**After:**
```javascript
let dbConnected = false;

const db = new sqlite3.Database('./database.db', (err) => {
  if (err) {
    logger.error('Failed to connect to database', { error: err.message });
    dbConnected = false;
    // Try reconnecting in 5 seconds
    setTimeout(() => connectDatabase(), 5000);
  } else {
    logger.info('Database connected');
    dbConnected = true;
  }
});

db.on('error', (err) => {
  logger.error('Database connection lost', { error: err.message });
  dbConnected = false;
});

db.configure('busyTimeout', 10000); // Wait up to 10 seconds if database is locked

// Middleware to check connection
function checkDatabase(req, res, next) {
  if (!dbConnected) {
    return res.status(503).json({
      success: false,
      error: 'Database temporarily unavailable'
    });
  }
  next();
}

module.exports = { db, checkDatabase };
```

---

## 6. EXTRACT SHARED ALERT LOGIC (2-3 hours)
### Why: Alert creation is duplicated in all 3 modules

**Current duplication:**
```javascript
// In conveyorController.js
db.run(`INSERT INTO conveyor_alerts ...`);

// In slagController.js
db.run(`INSERT INTO slag_alerts ...`);

// In pieceController.js
db.run(`INSERT INTO piece_alerts ...`);
```

**Better approach:** Create shared utility

**Create file:** `src/utils/alertManager.js`
```javascript
const db = require('../config/db');

function createAlert(alertData) {
  const {
    module,      // 'conveyor' | 'slag' | 'piece'
    event_id,
    furnace_id,
    alert_type,
    severity,
    message
  } = alertData;

  return new Promise((resolve, reject) => {
    // All modules use same table with 'module' column
    db.run(
      `INSERT INTO system_alerts 
       (module, event_id, furnace_id, alert_type, severity, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
      [module, event_id, furnace_id, alert_type, severity, message],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
}

module.exports = { createAlert };
```

**Use in controllers:**
```javascript
const { createAlert } = require('../utils/alertManager');

// In conveyorController.js
if (shouldGenerateAlert(health_score)) {
  await createAlert({
    module: 'conveyor',
    event_id: reading_id,
    furnace_id: conveyor_id,
    alert_type: health_score < 40 ? 'CRITICAL' : 'WARNING',
    severity: health_score < 40 ? 'High' : 'Medium',
    message: `Conveyor health score: ${health_score}`
  });
}
```

**Update database schema:**
```sql
-- Combine alerts into single table
CREATE TABLE IF NOT EXISTS system_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module TEXT NOT NULL, -- 'conveyor', 'slag', 'piece'
  event_id TEXT NOT NULL,
  furnace_id TEXT,
  alert_type TEXT,
  severity TEXT,
  message TEXT,
  status TEXT DEFAULT 'Active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME
);
```

---

## 7. ADD .env CONFIGURATION (30 minutes)
### Why: Separate secrets from code, enable dev/prod configs

**Create file:** `.env.example`
```
# Node environment
NODE_ENV=development

# Server
PORT=3000
LOG_LEVEL=info

# Database
DATABASE_PATH=./database.db
DATABASE_BACKUP_ENABLED=true
DATABASE_BACKUP_INTERVAL=3600000

# Rate limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Security
JWT_SECRET=your-secret-key-here-change-in-production
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173

# Features
ENABLE_PREDICTIVE_ALERTS=false
ENABLE_PLC_CONTROL=false
ALERT_EMAIL_ENABLED=false
```

**Update:** `src/config/config.js`
```javascript
require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databasePath: process.env.DATABASE_PATH || './database.db',
  logLevel: process.env.LOG_LEVEL || 'info',
  jwtSecret: process.env.JWT_SECRET,
  corsOrigins: process.env.CORS_ALLOWED_ORIGINS?.split(',') || ['*'],
  rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
};
```

**Update:** `src/server.js`
```javascript
const config = require('./config/config');

app.listen(config.port, () => {
  logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
});
```

**Install:** `npm install dotenv`

---

## 8. ADD GRACEFUL SHUTDOWN (1 hour)
### Why: Don't lose data when server restarts

**Update:** `src/server.js`
```javascript
const logger = require('./utils/logger');
const db = require('./config/db');

const server = app.listen(3000, () => {
  logger.info('Server started on port 3000');
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  
  server.close(() => {
    logger.info('HTTP server closed');
  });
  
  db.close((err) => {
    if (err) {
      logger.error('Error closing database', { error: err.message });
      process.exit(1);
    } else {
      logger.info('Database connection closed');
      process.exit(0);
    }
  });
  
  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after 30 seconds');
    process.exit(1);
  }, 30000);
});
```

---

## 9. DOCUMENT API ENDPOINTS (2-4 hours)
### Why: Frontend developer doesn't know what endpoints exist

**Create file:** `API_DOCUMENTATION.md`

```markdown
# SmartSteelOps API Documentation

## Conveyor Monitoring

### Record Health Reading
**POST** `/api/conveyor/readings`

**Request:**
```json
{
  "conveyor_id": "C001",
  "vibration": 5.2,
  "temperature": 65.0,
  "load": 75.0,
  "speed": 50.0
}
```

**Response:**
```json
{
  "success": true,
  "message": "Reading recorded",
  "data": {
    "reading_id": "R001",
    "health_score": 72.5,
    "status": "Good"
  }
}
```

**Validation:**
- `conveyor_id`: Required, string
- `vibration`: Required, number 0-100
- `temperature`: Required, number 0-100
- `load`: Required, number 0-100
- `speed`: Required, number 0-100

**Rate Limit:** 1000 requests/minute

---

## Slag Detection

### Create Slag Event
**POST** `/api/slag/events`

...similar format for each endpoint...
```

---

## 10. ADD UNIT TESTS FOR SERVICES (4-8 hours)
### Why: Know when you break things

**Create file:** `src/services/conveyorService.test.js`
```javascript
const { calculateHealthScore, shouldGenerateAlert } = require('./conveyorService');

describe('Conveyor Service', () => {
  describe('calculateHealthScore', () => {
    test('should return 100 when all metrics are perfect', () => {
      const result = calculateHealthScore({
        vibration: 0,
        temperature: 20,
        load: 0,
        speed: 50
      });
      expect(result).toBe(100);
    });
    
    test('should return low score when vibration is high', () => {
      const result = calculateHealthScore({
        vibration: 100,
        temperature: 20,
        load: 50,
        speed: 50
      });
      expect(result).toBeLessThan(50);
    });
  });
  
  describe('shouldGenerateAlert', () => {
    test('should generate alert when score < 40', () => {
      expect(shouldGenerateAlert(35)).toBe(true);
    });
    
    test('should NOT generate alert when score > 50', () => {
      expect(shouldGenerateAlert(60)).toBe(false);
    });
  });
});
```

**Install:** `npm install --save-dev jest`

**Add to package.json:**
```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch"
  }
}
```

---

## Priority: Do This Order

### Day 1 (4 hours)
- [ ] Add input validation
- [ ] Add rate limiting
- [ ] Commit and test

### Day 2 (3 hours)
- [ ] Add health check
- [ ] Add .env configuration
- [ ] Update documentation

### Day 3-4 (6 hours)
- [ ] Add error logging
- [ ] Add database connection retry
- [ ] Update documentation

### Day 5 (4 hours)
- [ ] Add graceful shutdown
- [ ] Extract alert logic
- [ ] Commit

### Day 6-7 (8 hours)
- [ ] Add unit tests
- [ ] Document endpoints
- [ ] Full test

---

## Testing These Changes

```bash
# Install dependencies
npm install express-rate-limit dotenv

# Test each endpoint with Postman
# Test rate limiting with:
# curl http://localhost:3000/api/conveyor/readings (in a loop)

# Test health endpoint:
curl http://localhost:3000/health

# Check logs:
tail -f src/logs/error.log
tail -f src/logs/info.log

# Run tests:
npm test
```

---

## Impact of These Changes

| Fix | Impact | Effort |
|-----|--------|--------|
| Input validation | Prevents garbage data | Small ✓ |
| Rate limiting | Prevents DoS | Small ✓ |
| Error logging | Can debug issues | Medium |
| Health checks | Production monitoring | Small ✓ |
| DB retry logic | More resilient | Small ✓ |
| Shared alerts | Less duplication | Medium |
| .env config | Dev/prod separation | Small ✓ |
| Graceful shutdown | No data loss | Small ✓ |
| API docs | Frontend unblocked | Medium |
| Unit tests | Confidence in code | Large |

---

## After Completing All 10

✅ You'll have a much more production-like codebase
✅ Logging and monitoring enabled
✅ Security vulnerabilities patched
✅ Better code quality
✅ Ready for Phase 2 (scalability)

**Estimated time:** 20-30 hours for a single developer
**Or:** 2-3 days for someone experienced

Start with #1 and #2 (smallest, highest security impact)!
