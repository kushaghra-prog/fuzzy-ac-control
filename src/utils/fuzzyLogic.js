// Piecewise-linear membership functions. Repeated endpoints create shoulders.
export function triangular(x, [a, b, c]) {
  if (x < a || x > c) return 0;
  if (x === b) return 1;
  if (x <= b) return b === a ? 1 : (x - a) / (b - a);
  return c === b ? 1 : (c - x) / (c - b);
}

export function trapezoidal(x, [a, b, c, d]) {
  if (x < a || x > d) return 0;
  if (x >= b && x <= c) return 1;
  if (x < b) return b === a ? 1 : (x - a) / (b - a);
  return d === c ? 1 : (d - x) / (d - c);
}

export const inputSets = {
  temperature: [
    { name: 'Cold', kind: 'trap', points: [0, 0, 15, 22], color: '#46b8e9' },
    { name: 'Comfortable', kind: 'tri', points: [18, 25, 32], color: '#7b83f6' },
    { name: 'Hot', kind: 'trap', points: [28, 35, 50, 50], color: '#f38e72' },
  ],
  humidity: [
    { name: 'Low', kind: 'trap', points: [0, 0, 30, 45], color: '#46b8e9' },
    { name: 'Medium', kind: 'tri', points: [30, 50, 70], color: '#7b83f6' },
    { name: 'High', kind: 'trap', points: [55, 70, 100, 100], color: '#f38e72' },
  ],
};

export const outputSets = [
  { name: 'Low', kind: 'trap', points: [0, 0, 500, 1000], color: '#46b8e9' },
  { name: 'Medium', kind: 'tri', points: [500, 1200, 1900], color: '#7b83f6' },
  { name: 'High', kind: 'tri', points: [1400, 2100, 2700], color: '#f2a96f' },
  { name: 'Very high', kind: 'trap', points: [2300, 2700, 3000, 3000], color: '#f07872' },
];

export function membership(set, x) {
  return set.kind === 'tri' ? triangular(x, set.points) : trapezoidal(x, set.points);
}

const ruleDefs = [
  { id: 1, text: 'IF temperature is Cold THEN fan is Low', when: ['Cold'], out: 'Low' },
  { id: 2, text: 'IF Comfortable AND humidity is Low THEN fan is Low', when: ['Comfortable', 'Low'], out: 'Low' },
  { id: 3, text: 'IF Comfortable AND humidity is Medium THEN fan is Medium', when: ['Comfortable', 'Medium'], out: 'Medium' },
  { id: 4, text: 'IF Comfortable AND humidity is High THEN fan is High', when: ['Comfortable', 'High'], out: 'High' },
  { id: 5, text: 'IF Hot AND humidity is Low THEN fan is Medium', when: ['Hot', 'Low'], out: 'Medium' },
  { id: 6, text: 'IF Hot AND humidity is Medium THEN fan is High', when: ['Hot', 'Medium'], out: 'High' },
  { id: 7, text: 'IF Hot AND humidity is High THEN fan is Very high', when: ['Hot', 'High'], out: 'Very high' },
];

export function simulate(temperature, humidity) {
  const temp = Object.fromEntries(inputSets.temperature.map(s => [s.name, membership(s, temperature)]));
  const humid = Object.fromEntries(inputSets.humidity.map(s => [s.name, membership(s, humidity)]));
  const rules = ruleDefs.map(r => {
    const strength = r.when.length === 1 ? temp[r.when[0]] : Math.min(temp[r.when[0]], humid[r.when[1]]);
    return { ...r, strength };
  });
  const activations = Object.fromEntries(outputSets.map(s => [s.name, Math.max(0, ...rules.filter(r => r.out === s.name).map(r => r.strength))]));
  const aggregate = [];
  // The 1 RPM grid numerically integrates the actual max-aggregated, clipped output.
  for (let rpm = 0; rpm <= 3000; rpm += 1) {
    const degree = Math.max(0, ...outputSets.map(s => Math.min(activations[s.name], membership(s, rpm))));
    aggregate.push({ rpm, degree });
  }
  const area = aggregate.reduce((sum, p) => sum + p.degree, 0);
  const moment = aggregate.reduce((sum, p) => sum + p.rpm * p.degree, 0);
  const speed = area === 0 ? 0 : moment / area;
  return { temp, humid, rules, activations, aggregate, speed, maxFiring: Math.max(...rules.map(r => r.strength)) };
}

export const ruleDefinitions = ruleDefs;
