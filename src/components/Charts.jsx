import React from 'react';
import { Area, CartesianGrid, ComposedChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { membership, outputSets } from '../utils/fuzzyLogic.js';

export function MembershipChart({ sets, value, min, max }) {
  const rows = Array.from({ length: 101 }, (_, i) => {
    const x = min + (max - min) * i / 100;
    return { x, ...Object.fromEntries(sets.map(set => [set.name, membership(set, x)])) };
  });

  return <div className="chart-area membership-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
    <CartesianGrid stroke="#edf1f6" vertical={false}/>
    <XAxis dataKey="x" type="number" domain={[min, max]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#92a0b3' }} tickCount={6}/>
    <YAxis domain={[0, 1]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#92a0b3' }} ticks={[0, .5, 1]}/>
    <Tooltip formatter={v => Number(v).toFixed(2)} labelFormatter={x => `${Number(x).toFixed(0)} input units`} contentStyle={{ border: '1px solid #e8edf4', borderRadius: 10, fontSize: 11 }}/>
    {sets.map(set => <Line key={set.name} name={set.name} dataKey={set.name} type="linear" stroke={set.color} strokeWidth={2.5} dot={false} isAnimationActive={false}/>)}
    <ReferenceLine x={value} stroke="#152d49" strokeDasharray="4 4" label={{ value: `${value}`, fill: '#152d49', fontSize: 10, position: 'insideTopRight' }}/>
  </LineChart></ResponsiveContainer></div>;
}

export function OutputChart({ result, large = false }) {
  const data = result.aggregate.filter((_, i) => i % 10 === 0).map(point => ({
    ...point,
    ...Object.fromEntries(outputSets.map(set => [
      `${set.name} clipped`,
      Math.min(result.activations[set.name], membership(set, point.rpm)),
    ])),
  }));

  return <div className={`output-chart ${large ? 'large' : ''}`}><ResponsiveContainer width="100%" height="100%"><ComposedChart data={data} margin={{ top: 10, right: 14, left: -22, bottom: 0 }}>
    <CartesianGrid stroke="#edf1f6" vertical={false}/>
    <XAxis dataKey="rpm" type="number" domain={[0, 3000]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#92a0b3' }} tickCount={7}/>
    <YAxis domain={[0, 1]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#92a0b3' }} ticks={[0, .5, 1]}/>
    <Tooltip formatter={v => Number(v).toFixed(3)} labelFormatter={x => `${x} RPM`} contentStyle={{ border: '1px solid #e8edf4', borderRadius: 10, fontSize: 11 }}/>
    <Area dataKey="degree" name="Aggregated output" type="linear" stroke="#3bb3d8" fill="#c6eff7" fillOpacity={.58} strokeWidth={2.2} isAnimationActive={false}/>
    {outputSets.map(set => <Line key={set.name} dataKey={`${set.name} clipped`} name={`${set.name} clipped`} type="linear" stroke={set.color} strokeWidth={1.3} strokeDasharray="4 3" dot={false} isAnimationActive={false}/>)}
    <ReferenceLine x={result.speed} stroke="#e78362" strokeWidth={2} strokeDasharray="5 4" label={{ value: `centroid ${Math.round(result.speed)} RPM`, fill: '#b35f4c', fontSize: 10, position: 'insideTopRight' }}/>
  </ComposedChart></ResponsiveContainer></div>;
}
