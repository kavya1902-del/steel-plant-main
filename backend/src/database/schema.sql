CREATE TABLE IF NOT EXISTS conveyors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conveyor_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  line_id TEXT,
  status TEXT DEFAULT 'Normal',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS conveyor_data (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conveyor_id TEXT NOT NULL,
  speed REAL NOT NULL,
  load_value REAL NOT NULL,
  vibration REAL NOT NULL,
  temperature REAL NOT NULL,
  motor_current REAL,
  health_score REAL,
  status TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conveyor_id) REFERENCES conveyors(conveyor_id)
);

CREATE TABLE IF NOT EXISTS conveyor_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conveyor_id TEXT NOT NULL,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'Active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME,
  FOREIGN KEY (conveyor_id) REFERENCES conveyors(conveyor_id)
);

CREATE TABLE IF NOT EXISTS piece_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT UNIQUE NOT NULL,
  process_id TEXT,
  product_type TEXT NOT NULL,
  section_size TEXT,
  length TEXT,
  grade TEXT,
  line_id TEXT,
  machine_id TEXT,
  shift TEXT,
  operator_name TEXT,
  expected_count INTEGER NOT NULL,
  actual_count INTEGER DEFAULT 0,
  difference INTEGER DEFAULT 0,
  accuracy_percentage REAL DEFAULT 0,
  status TEXT DEFAULT 'In Progress',
  severity TEXT DEFAULT 'Low',
  alert_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS piece_count_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,
  process_id TEXT,
  line_id TEXT,
  machine_id TEXT,
  sensor_id TEXT,
  camera_id TEXT,
  frame_id TEXT,
  object_id TEXT,
  signal_type TEXT,
  detected_count INTEGER DEFAULT 1,
  confidence_score REAL,
  crossing_direction TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES piece_batches(batch_id)
);

CREATE TABLE IF NOT EXISTS piece_count_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'Active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME,
  FOREIGN KEY (batch_id) REFERENCES piece_batches(batch_id)
);

CREATE TABLE IF NOT EXISTS piece_count_corrections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,
  old_count INTEGER NOT NULL,
  corrected_count INTEGER NOT NULL,
  correction_reason TEXT,
  corrected_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES piece_batches(batch_id)
);

CREATE TABLE IF NOT EXISTS piece_count_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,
  process_id TEXT,
  product_type TEXT NOT NULL,
  section_size TEXT,
  length TEXT,
  grade TEXT,
  line_id TEXT,
  machine_id TEXT,
  shift TEXT,
  operator_name TEXT,
  expected_count INTEGER NOT NULL,
  actual_count INTEGER DEFAULT 0,
  difference INTEGER DEFAULT 0,
  accuracy_percentage REAL DEFAULT 0,
  status TEXT DEFAULT 'In Progress',
  severity TEXT DEFAULT 'Low',
  alert_message TEXT,
  total_readings INTEGER DEFAULT 0,
  active_alerts INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES piece_batches(batch_id)
);

CREATE TABLE IF NOT EXISTS slag_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT UNIQUE NOT NULL,
  process_id TEXT,
  furnace_id TEXT NOT NULL,
  heat_id TEXT NOT NULL,
  tap_id TEXT NOT NULL,
  process_area TEXT,
  slag_percentage REAL NOT NULL,
  steel_percentage REAL,
  confidence_score REAL,
  stream_temperature REAL,
  detection_method TEXT,
  status TEXT,
  severity TEXT,
  action_recommended TEXT,
  action_taken TEXT,
  plc_signal TEXT,
  operator_name TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS slag_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  process_id TEXT,
  furnace_id TEXT,
  heat_id TEXT,
  tap_id TEXT,
  camera_id TEXT,
  frame_id TEXT,
  slag_percentage REAL,
  steel_percentage REAL,
  confidence_score REAL,
  stream_temperature REAL,
  detection_method TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES slag_events(event_id)
);

CREATE TABLE IF NOT EXISTS slag_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  furnace_id TEXT,
  heat_id TEXT,
  alert_type TEXT,
  severity TEXT,
  message TEXT,
  status TEXT DEFAULT 'Active',
  plc_signal TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME,
  FOREIGN KEY (event_id) REFERENCES slag_events(event_id)
);

CREATE TABLE IF NOT EXISTS plc_signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT,
  process_id TEXT,
  furnace_id TEXT,
  heat_id TEXT,
  signal_type TEXT,
  signal_value TEXT,
  status TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
