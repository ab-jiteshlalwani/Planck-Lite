import { useMemo } from 'react';
import { SolverResult } from '../solvers';

interface EnergyChartProps {
  results: Record<string, SolverResult>;
  activeBackends: string[];
}

export default function EnergyChart({ results, activeBackends }: EnergyChartProps) {
  // Extract trajectories for the active backends
  const chartData = useMemo(() => {
    const list: Array<{ backend: string; color: string; name: string; points: Array<{ x: number; y: number }> }> = [];

    const backendMeta: Record<string, { name: string; color: string }> = {
      ibm: { name: 'IBM QAOA (Limited Map)', color: '#3b82f6' }, // Blue
      ionq: { name: 'IonQ QAOA (All-to-All)', color: '#10b981' }, // Emerald/Green
      dwave: { name: 'D-Wave (Annealing)', color: '#f59e0b' } // Amber/Orange
    };

    activeBackends.forEach(backend => {
      const result = results[backend];
      if (result && result.trajectory && result.trajectory.length > 0) {
        const meta = backendMeta[backend] || { name: backend.toUpperCase(), color: '#64748b' };
        list.push({
          backend,
          color: meta.color,
          name: meta.name,
          points: result.trajectory.map(p => ({ x: p.iteration, y: p.value }))
        });
      }
    });

    return list;
  }, [results, activeBackends]);

  // Compute graph bounds
  const bounds = useMemo(() => {
    let minY = Infinity;
    let maxY = -Infinity;
    let maxX = 30; // default length

    chartData.forEach(curve => {
      curve.points.forEach(p => {
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (p.x > maxX) maxX = p.x;
      });
    });

    if (minY === Infinity) minY = -10;
    if (maxY === -Infinity) maxY = 10;

    // Add padding to Y bounds
    const diff = maxY - minY;
    minY -= diff * 0.1 || 1.0;
    maxY += diff * 0.1 || 1.0;

    return { minY, maxY, maxX };
  }, [chartData]);

  // SVG Chart Dimensions
  const width = 500;
  const height = 260;
  const padding = { top: 20, right: 30, bottom: 40, left: 50 };

  const scaleX = (x: number) => {
    return padding.left + (x / bounds.maxX) * (width - padding.left - padding.right);
  };

  const scaleY = (y: number) => {
    const range = bounds.maxY - bounds.minY;
    const innerHeight = height - padding.top - padding.bottom;
    return padding.top + innerHeight - ((y - bounds.minY) / range) * innerHeight;
  };

  // Generate SVG path for a curve
  const getPathD = (points: Array<{ x: number; y: number }>) => {
    if (points.length === 0) return '';
    return points
      .map((p, idx) => {
        const sx = scaleX(p.x);
        const sy = scaleY(p.y);
        return `${idx === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
      })
      .join(' ');
  };

  // Generate grid lines
  const gridLinesY = useMemo(() => {
    const lines = [];
    const count = 5;
    for (let i = 0; i <= count; i++) {
      const val = bounds.minY + (i / count) * (bounds.maxY - bounds.minY);
      lines.push(val);
    }
    return lines;
  }, [bounds]);

  const gridLinesX = useMemo(() => {
    const lines = [];
    const count = 6;
    for (let i = 0; i <= count; i++) {
      const val = Math.round((i / count) * bounds.maxX);
      if (val > 0) lines.push(val);
    }
    return lines;
  }, [bounds]);

  return (
    <div className="w-full flex flex-col bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h4 className="font-bold text-sm text-slate-800">Energy Minimization History</h4>
          <p className="text-xs text-slate-500">Real-time solver convergence trajectory per iteration</p>
        </div>
        {/* Legends */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {chartData.map(curve => (
            <div key={curve.backend} className="flex items-center gap-1.5 text-xs font-semibold">
              <span className="w-3 h-0.75 rounded-full" style={{ backgroundColor: curve.color }}></span>
              <span className="text-slate-600">{curve.name.split(' (')[0]}</span>
            </div>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex-1 flex items-center justify-center min-h-[180px] bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <p className="text-xs text-slate-400 font-medium">No active solver trajectory selected</p>
        </div>
      ) : (
        <div className="relative w-full overflow-hidden flex-1 select-none">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
            {/* Y-axis grids and labels */}
            {gridLinesY.map((yVal, idx) => {
              const sy = scaleY(yVal);
              return (
                <g key={`y-grid-${idx}`} className="opacity-40">
                  <line
                    x1={padding.left}
                    y1={sy}
                    x2={width - padding.right}
                    y2={sy}
                    stroke="#e2e8f0"
                    strokeWidth={1}
                    strokeDasharray="3,3"
                  />
                  <text
                    x={padding.left - 10}
                    y={sy + 4}
                    textAnchor="end"
                    className="font-mono text-[9px] fill-slate-400 font-semibold"
                  >
                    {yVal.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* X-axis grids and labels */}
            {gridLinesX.map((xVal, idx) => {
              const sx = scaleX(xVal);
              return (
                <g key={`x-grid-${idx}`} className="opacity-40">
                  <line
                    x1={sx}
                    y1={padding.top}
                    x2={sx}
                    y2={height - padding.bottom}
                    stroke="#e2e8f0"
                    strokeWidth={1}
                    strokeDasharray="3,3"
                  />
                  <text
                    x={sx}
                    y={height - padding.bottom + 15}
                    textAnchor="middle"
                    className="font-mono text-[9px] fill-slate-400 font-semibold"
                  >
                    {xVal}
                  </text>
                </g>
              );
            })}

            {/* Axis Titles */}
            <text
              x={padding.left - 42}
              y={height / 2}
              transform={`rotate(-90, ${padding.left - 42}, ${height / 2})`}
              textAnchor="middle"
              className="fill-slate-400 font-medium text-[9px] uppercase tracking-wider"
            >
              Energy / Cost
            </text>
            <text
              x={padding.left + (width - padding.left - padding.right) / 2}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-400 font-medium text-[9px] uppercase tracking-wider"
            >
              Optimization Iterations
            </text>

            {/* Solid Axes */}
            <line
              x1={padding.left}
              y1={height - padding.bottom}
              x2={width - padding.right}
              y2={height - padding.bottom}
              stroke="#cbd5e1"
              strokeWidth={1.5}
            />
            <line
              x1={padding.left}
              y1={padding.top}
              x2={padding.left}
              y2={height - padding.bottom}
              stroke="#cbd5e1"
              strokeWidth={1.5}
            />

            {/* Trajectory Curves */}
            {chartData.map(curve => {
              const d = getPathD(curve.points);
              return (
                <g key={`path-${curve.backend}`}>
                  {/* Subtle outer glow path */}
                  <path
                    d={d}
                    fill="none"
                    stroke={curve.color}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="opacity-15"
                  />
                  {/* Primary sharp path */}
                  <path
                    d={d}
                    fill="none"
                    stroke={curve.color}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Scatter dots for milestones */}
                  {curve.points.map((p, pIdx) => {
                    const isMilestone =
                      pIdx === 0 ||
                      pIdx === curve.points.length - 1 ||
                      pIdx % 5 === 0;
                    if (!isMilestone) return null;
                    return (
                      <circle
                        key={`dot-${curve.backend}-${pIdx}`}
                        cx={scaleX(p.x)}
                        cy={scaleY(p.y)}
                        r={3}
                        fill={curve.color}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        className="transition-all duration-300 hover:r-5 cursor-pointer"
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
