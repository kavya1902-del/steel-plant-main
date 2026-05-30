function analyzeSlagEvent(data) {
  const slag = Number(data.slag_percentage);
  const confidence = Number(data.confidence_score || 0);

  let status = "Normal";
  let severity = "Low";
  let action_recommended = "Continue tapping";
  let plc_signal = "NO_SIGNAL";

  if (slag >= 50 && confidence >= 80) {
    status = "Critical Slag Carryover";
    severity = "Critical";
    action_recommended =
      "Stop tapping immediately and trigger slag stopper";
    plc_signal = "STOP_TAPPING_SIGNAL";
  } else if (slag >= 35 && confidence >= 80) {
    status = "Slag Detected";
    severity = "High";
    action_recommended =
      "Alert operator and prepare tapping stop";
    plc_signal = "SLAG_ALERT_SIGNAL";
  } else if (slag >= 20) {
    status = "Warning";
    severity = "Medium";
    action_recommended =
      "Monitor slag percentage closely";
    plc_signal = "WARNING_SIGNAL";
  }

  return {
    steel_percentage: 100 - slag,
    status,
    severity,
    action_recommended,
    plc_signal
  };
}

function shouldGenerateSlagAlert(status) {
  return (
    status === "Warning" ||
    status === "Slag Detected" ||
    status === "Critical Slag Carryover"
  );
}

module.exports = {
  analyzeSlagEvent,
  shouldGenerateSlagAlert
};
