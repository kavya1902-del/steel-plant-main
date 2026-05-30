const {
  defaultMockProfile,
  conveyorMockProfiles
} = require("../data/mockConveyorData");

function randomFloat(min, max, decimals = 1) {
  return Number((Math.random() * (max - min) + min).toFixed(decimals));
}

function readValue(profile, key, overrideValue) {
  if (overrideValue !== undefined && overrideValue !== null) {
    return Number(overrideValue);
  }

  const field = profile[key];
  return randomFloat(field.min, field.max, field.decimals);
}

function generateMockConveyorReading(conveyor_id, overrides = {}) {
  const profile = conveyorMockProfiles[conveyor_id] || defaultMockProfile;

  return {
    conveyor_id,
    speed: readValue(profile, "speed", overrides.speed),
    load_value: readValue(profile, "load_value", overrides.load_value),
    vibration: readValue(profile, "vibration", overrides.vibration),
    temperature: readValue(profile, "temperature", overrides.temperature),
    motor_current: readValue(profile, "motor_current", overrides.motor_current)
  };
}

module.exports = {
  generateMockConveyorReading
};
