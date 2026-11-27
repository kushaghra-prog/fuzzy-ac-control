import test from 'node:test';
import assert from 'node:assert/strict';
import { inputSets, membership, outputSets, simulate, triangular, trapezoidal } from '../src/utils/fuzzyLogic.js';
import { advanceRoom } from '../src/utils/roomModel.js';

test('triangular membership has zero edges and a unit peak', () => {
  assert.equal(triangular(18, [18, 25, 32]), 0);
  assert.equal(triangular(25, [18, 25, 32]), 1);
  assert.equal(triangular(32, [18, 25, 32]), 0);
  assert.equal(triangular(10, [18, 25, 32]), 0);
});

test('trapezoids handle left and right shoulder boundaries', () => {
  assert.equal(trapezoidal(0, [0, 0, 15, 22]), 1);
  assert.equal(trapezoidal(15, [0, 0, 15, 22]), 1);
  assert.equal(trapezoidal(22, [0, 0, 15, 22]), 0);
  assert.equal(trapezoidal(50, [28, 35, 50, 50]), 1);
  assert.equal(trapezoidal(100, [0, 0, 30, 45]), 0);
});

test('default sensor readings fuzzify into overlapping sets', () => {
  const result = simulate(30, 60);
  assert.equal(result.temp.Cold, 0);
  assert.ok(Math.abs(result.temp.Comfortable - 2 / 7) < 1e-12);
  assert.ok(Math.abs(result.temp.Hot - 2 / 7) < 1e-12);
  assert.equal(result.humid.Low, 0);
  assert.equal(result.humid.Medium, 0.5);
  assert.ok(Math.abs(result.humid.High - 1 / 3) < 1e-12);
});

test('seven Mamdani rules use MIN for AND and produce expected activations', () => {
  const cold = simulate(0, 0);
  assert.equal(cold.rules.length, 7);
  assert.deepEqual(cold.rules.filter(rule => rule.strength > 0).map(rule => rule.id), [1]);
  assert.equal(cold.rules[0].strength, 1);

  const overlap = simulate(30, 60);
  assert.deepEqual(overlap.rules.filter(rule => rule.strength > 0).map(rule => rule.id), [3, 4, 6, 7]);
  for (const rule of overlap.rules.filter(rule => rule.strength > 0)) {
    const expected = rule.when.length === 1
      ? overlap.temp[rule.when[0]]
      : Math.min(overlap.temp[rule.when[0]], overlap.humid[rule.when[1]]);
    assert.equal(rule.strength, expected);
  }
});

test('Mamdani clipping and MAX aggregation match each output activation', () => {
  const result = simulate(30, 60);
  const rpmSamples = [0, 500, 1000, 1200, 1900, 2100, 2700, 3000];
  for (const rpm of rpmSamples) {
    const aggregate = result.aggregate[rpm].degree;
    const expected = Math.max(0, ...outputSets.map(set =>
      Math.min(result.activations[set.name], membership(set, rpm))));
    assert.equal(aggregate, expected);
    assert.ok(aggregate >= 0 && aggregate <= 1);
  }
  assert.equal(result.activations.Low, 0);
  assert.ok(result.activations.Medium > 0);
  assert.ok(result.activations.High > 0);
  assert.ok(result.activations['Very high'] > 0);
});

test('centroid is integrated from the aggregated output and stays within fan range', () => {
  const comfortable = simulate(25, 50);
  assert.ok(Math.abs(comfortable.speed - 1200) < 1e-8);
  for (const [temperature, humidity] of [[0, 0], [30, 60], [38, 85], [50, 100]]) {
    const result = simulate(temperature, humidity);
    const area = result.aggregate.reduce((sum, point) => sum + point.degree, 0);
    const moment = result.aggregate.reduce((sum, point) => sum + point.rpm * point.degree, 0);
    assert.ok(area > 0, `expected a nonempty output at ${temperature}°C / ${humidity}%`);
    assert.ok(Math.abs(result.speed - moment / area) < 1e-10);
    assert.ok(result.speed >= 0 && result.speed <= 3000);
  }
});

test('temperature and humidity memberships remain bounded at sensor limits', () => {
  for (const [sets, max] of [[inputSets.temperature, 50], [inputSets.humidity, 100]]) {
    for (const value of [0, max]) {
      for (const set of sets) {
        const degree = membership(set, value);
        assert.ok(degree >= 0 && degree <= 1);
      }
    }
  }
});

test('room model cools and dehumidifies under compressor load', () => {
  const next = advanceRoom({ temperature: 30, humidity: 60, outdoorTemperature: 34, outdoorHumidity: 65, setpoint: 24, fanRpm: 2400, compressorOn: false, minutes: 10 });
  assert.equal(next.compressorOn, true);
  assert.ok(next.temperature < 30);
  assert.ok(next.humidity < 60);
});

test('room model cycles compressor off below the thermostat deadband and bounds sensor values', () => {
  const next = advanceRoom({ temperature: 23, humidity: 99.9, outdoorTemperature: 50, outdoorHumidity: 100, setpoint: 24, fanRpm: 3000, compressorOn: true, minutes: 10 });
  assert.equal(next.compressorOn, false);
  assert.ok(next.temperature >= 0 && next.temperature <= 50);
  assert.ok(next.humidity >= 0 && next.humidity <= 100);
});
