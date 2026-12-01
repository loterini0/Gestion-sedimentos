'use client';

import { monthLabel, type SeriesRow } from '../../lib/j2-data';

interface SeriesChartProps {
  rows: SeriesRow[];
  selectedDate: string;
  onSelect: (date: string) => void;
}

export default function SeriesChart({ rows, selectedDate, onSelect }: SeriesChartProps) {
  const width = 900;
  const height = 270;
  const left = 52;
  const top = 22;
  const plotWidth = width - left - 26;
  const plotHeight = height - top - 46;
  const values = rows.flatMap(row => row.value === null ? [] : [row.value]);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const padding = Math.max((maximum - minimum) * 0.25, Math.abs(maximum) * 0.05, 0.01);
  const low = minimum - padding;
  const high = maximum + padding;
  const firstTime = Date.parse(rows[0].date);
  const timeSpan = Math.max(1, Date.parse(rows.at(-1)!.date) - firstTime);
  const x = (date: string) => left + (Date.parse(date) - firstTime) / timeSpan * plotWidth;
  const y = (value: number) => top + (high - value) / (high - low) * plotHeight;
  let startsSegment = true;
  const commands: string[] = [];
  for (const row of rows) {
    if (row.value === null) { startsSegment = true; continue; }
    commands.push(`${startsSegment ? 'M' : 'L'} ${x(row.date)} ${y(row.value)}`);
    startsSegment = false;
  }
  const selected = rows.find(row => row.date === selectedDate);

  return (
    <div className="j2-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Serie temporal con valores ausentes representados como vacíos. Selecciona el mes con el control inferior.">
        {[0, 1, 2, 3, 4].map(tick => {
          const value = low + (high - low) * tick / 4;
          return (
            <g key={tick}>
              <line x1={left} x2={width - 26} y1={y(value)} y2={y(value)} stroke="#dce5ec" strokeDasharray="4 5" />
              <text x={left - 12} y={y(value) + 5} textAnchor="end">{value.toFixed(2).replace('.', ',')}</text>
            </g>
          );
        })}
        <path d={commands.join(' ')} fill="none" stroke="#2368a9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {rows.map((row, index) => (
          <g key={row.date}>
            {(index % Math.max(1, Math.ceil(rows.length / 6)) === 0 || index === rows.length - 1) && (
              <text x={x(row.date)} y={height - 12} textAnchor="middle">{monthLabel(row.date).slice(0, 3)}</text>
            )}
            {row.value === null ? (
              <g><line x1={x(row.date)} x2={x(row.date)} y1={top} y2={top + plotHeight} stroke="#d7ab64" strokeDasharray="3 6" /><text x={x(row.date)} y={top + 16} textAnchor="middle" className="j2-missing-label">Sin dato</text></g>
            ) : (
              <circle cx={x(row.date)} cy={y(row.value)} r={row.date === selectedDate ? 6 : 4} fill={row.date === selectedDate ? '#0d385e' : '#2368a9'} stroke="white" strokeWidth="2" />
            )}
          </g>
        ))}
        {selected && selected.value !== null && <line x1={x(selected.date)} x2={x(selected.date)} y1={y(selected.value) + 8} y2={top + plotHeight} stroke="#7897af" strokeDasharray="3 5" />}
      </svg>
      <label htmlFor="j2-month">Periodo de la serie <strong>{selected ? monthLabel(selected.date) : 'Selecciona un periodo'}</strong></label>
      <input id="j2-month" type="range" min={0} max={rows.length - 1} value={Math.max(0, rows.findIndex(row => row.date === selectedDate))} onChange={event => onSelect(rows[Number(event.target.value)].date)} aria-label="Seleccionar mes de la serie" />
    </div>
  );
}
