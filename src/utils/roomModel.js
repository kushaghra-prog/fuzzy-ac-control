// Educational lumped-room model. Rates are intentionally slow and approximate;
// they are not a substitute for measurements or an HVAC commissioning model.
export function advanceRoom({ temperature, humidity, outdoorTemperature, outdoorHumidity, setpoint, fanRpm, compressorOn, minutes = 1 }) {
  const dt = Math.max(0, Math.min(15, minutes));
  let compressor = compressorOn;
  if (temperature >= setpoint + 0.35) compressor = true;
  if (temperature <= setpoint - 0.35) compressor = false;

  const airflow = 0.3 + 0.7 * Math.max(0, Math.min(3000, fanRpm)) / 3000;
  const envelopeGain = (outdoorTemperature - temperature) * 0.0018 * dt;
  const internalGain = 0.003 * dt;
  const cooling = compressor ? 0.085 * airflow * dt : 0;
  const nextTemperature = Math.max(0, Math.min(50, temperature + envelopeGain + internalGain - cooling));

  const ventilationMoisture = (outdoorHumidity - humidity) * 0.001 * dt;
  const occupantMoisture = 0.025 * dt;
  const condensateRemoval = compressor ? 0.09 * airflow * dt : 0;
  const nextHumidity = Math.max(0, Math.min(100, humidity + ventilationMoisture + occupantMoisture - condensateRemoval));

  return {
    temperature: Math.round(nextTemperature * 100) / 100,
    humidity: Math.round(nextHumidity * 100) / 100,
    compressorOn: compressor,
  };
}
