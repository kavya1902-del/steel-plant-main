const defaultMockProfile = {
  speed: { min: 1.2, max: 2.8, decimals: 1 },
  load_value: { min: 45, max: 85, decimals: 1 },
  vibration: { min: 2.2, max: 6.5, decimals: 1 },
  temperature: { min: 50, max: 78, decimals: 1 },
  motor_current: { min: 35, max: 58, decimals: 1 }
};

const conveyorMockProfiles = {
  "CV-101": {
    speed: { min: 2.0, max: 2.9, decimals: 1 },
    load_value: { min: 50, max: 82, decimals: 1 },
    vibration: { min: 2.0, max: 6.0, decimals: 1 },
    temperature: { min: 48, max: 74, decimals: 1 },
    motor_current: { min: 36, max: 54, decimals: 1 }
  },
  "CV-102": {
    speed: { min: 1.4, max: 2.4, decimals: 1 },
    load_value: { min: 58, max: 90, decimals: 1 },
    vibration: { min: 2.8, max: 7.8, decimals: 1 },
    temperature: { min: 56, max: 86, decimals: 1 },
    motor_current: { min: 42, max: 63, decimals: 1 }
  },
  "CV-103": {
    speed: { min: 1.8, max: 2.6, decimals: 1 },
    load_value: { min: 52, max: 84, decimals: 1 },
    vibration: { min: 2.4, max: 6.8, decimals: 1 },
    temperature: { min: 52, max: 80, decimals: 1 },
    motor_current: { min: 39, max: 60, decimals: 1 }
  },
  "CV-104": {
    speed: { min: 1.6, max: 2.5, decimals: 1 },
    load_value: { min: 55, max: 88, decimals: 1 },
    vibration: { min: 2.5, max: 7.2, decimals: 1 },
    temperature: { min: 54, max: 82, decimals: 1 },
    motor_current: { min: 40, max: 61, decimals: 1 }
  },
  "CV-105": {
    speed: { min: 2.1, max: 3.0, decimals: 1 },
    load_value: { min: 42, max: 75, decimals: 1 },
    vibration: { min: 1.9, max: 5.8, decimals: 1 },
    temperature: { min: 47, max: 72, decimals: 1 },
    motor_current: { min: 33, max: 52, decimals: 1 }
  }
};

module.exports = {
  defaultMockProfile,
  conveyorMockProfiles
};
