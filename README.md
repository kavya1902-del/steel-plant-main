# SmartSteelOps — Industrial Intelligence Platform

A professional, futuristic frontend for the SmartSteelOps steel plant monitoring backend.

## 🚀 Quick Start

Double-click **`start.bat`** — it will:
1. Install backend Node.js dependencies (first run only)
2. Initialize the SQLite database with seed data
3. Start the Express backend on **port 5000**
4. Open the frontend dashboard in your browser

## Manual Start

```bash
# In /backend
npm install
node src/database/initDb.js
node src/server.js
```
Then open `frontend/index.html` in your browser.

## 📋 Frontend Features

### Dashboard
- Live KPI cards: conveyors, health score, piece count, slag %
- Donut charts for all three modules
- Combined active alerts panel

### Conveyor Monitor (`/api/conveyors`)
- Health score cards for all 5 conveyors (CV-101 to CV-105)
- Metrics: speed, load, vibration, temperature
- Per-conveyor health trend line chart (modal)
- Simulate individual or all conveyors

### Piece Counter (`/api/piece-count`)
- Batch registry table with accuracy stats
- Create new production batches via form
- Simulate sensor readings per batch
- Verify batches and track shortage/excess

### Slag Detection (`/api/slag`)
- Slag events table with PLC signals
- Severity-coded alerts
- Latest PLC signal feed
- Avg slag % monitoring

## 🎨 Design
- **Theme:** Dark industrial with amber/teal/red accents
- **Font:** Rajdhani (headings) + Inter (body) + Share Tech Mono (data)
- **Auto-refresh:** Every 15 seconds
- **Live clock** in topbar
