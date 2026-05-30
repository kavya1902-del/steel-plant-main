function analyzeConveyorData(data) {
  let healthScore = 100;
  const alerts = [];

  const speed = Number(data.speed);
  const loadValue = Number(data.load_value);
  const vibration = Number(data.vibration);
  const temperature = Number(data.temperature);

  if (vibration > 6) {
    healthScore -= 25;
    alerts.push({
      alert_type: "High Vibration",
      severity: "High",
      message: "Vibration level is above safe limit. Bearing or alignment issue may occur."
    });
  }

  if (temperature > 75) {
    healthScore -= 25;
    alerts.push({
      alert_type: "Overheating",
      severity: "High",
      message: "Motor or conveyor temperature is above safe operating limit."
    });
  }

  if (loadValue > 80) {
    healthScore -= 20;
    alerts.push({
      alert_type: "Overload",
      severity: "Medium",
      message: "Conveyor load is above recommended limit."
    });
  }

  if (speed < 1.5) {
    healthScore -= 15;
    alerts.push({
      alert_type: "Low Speed",
      severity: "Medium",
      message: "Conveyor speed is below normal operating range."
    });
  }

  if (healthScore < 0) {
    healthScore = 0;
  }

  let status = "Normal";

  if (healthScore < 50) {
    status = "Critical";
  } else if (healthScore < 75) {
    status = "Warning";
  }

  return {
    health_score: healthScore,
    status,
    alerts
  };
}

module.exports = {
  analyzeConveyorData
};
