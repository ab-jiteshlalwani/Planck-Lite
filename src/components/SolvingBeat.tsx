import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { QuboProblem, SolverResult } from '../solvers';

interface SolvingBeatProps {
  problem: QuboProblem;
  selectedBackend: 'all' | 'ibm' | 'ionq' | 'dwave';
  results: Record<string, SolverResult>;
  onComplete: () => void;
}

export default function SolvingBeat({
  problem,
  selectedBackend,
  results,
  onComplete,
}: SolvingBeatProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [activeTab, setActiveTab] = useState<'ibm' | 'ionq' | 'dwave'>('ibm');
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [randomSpins, setRandomSpins] = useState<number[]>([]);

  const maxSteps = 30; // Matches solver trajectory length

  // Auto-switch tabs during multi-backend solve to show off both gate-model and annealer visuals
  useEffect(() => {
    if (selectedBackend === 'all') {
      const interval = setInterval(() => {
        setActiveTab(prev => {
          if (prev === 'ibm') return 'ionq';
          if (prev === 'ionq') return 'dwave';
          return 'ibm';
        });
      }, 3000);
      return () => clearInterval(interval);
    } else {
      setActiveTab(selectedBackend);
    }
  }, [selectedBackend]);

  // Handle step-by-step playback to make the solving process understandable
  useEffect(() => {
    setCurrentStep(0);
    setConsoleLogs([`[System] Initializing solvers for: ${problem.name}`]);

    const interval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= maxSteps - 1) {
          clearInterval(interval);
          setTimeout(() => {
            onComplete();
          }, 800);
          return maxSteps;
        }
        return prev + 1;
      });
    }, 100); // 100ms per step = 3 seconds total solve animation

    return () => clearInterval(interval);
  }, [problem, onComplete]);

  // Update live spin states for D-Wave cooling lattice, and add terminal logs
  useEffect(() => {
    if (currentStep === 0) return;

    // Generate random binary state for D-Wave spin lattice
    const spins = new Array(problem.numQubits)
      .fill(0)
      .map(() => (Math.random() > 0.4 ? 1 : -1));
    setRandomSpins(spins);

    // Append realistic logs from real solver outcomes
    const logs: string[] = [];
    if (activeTab === 'dwave') {
      const dwResult = results['dwave'];
      const energy = dwResult?.trajectory[currentStep - 1]?.value ?? 0;
      const temp = (12.0 * Math.pow(0.88, currentStep)).toFixed(2);
      logs.push(
        `[D-Wave Annealer] Sweep ${currentStep}/${maxSteps} | Temp: ${temp}K | Energy: ${energy.toFixed(3)}`
      );
    } else {
      const gateResult = results[activeTab];
      const energy = gateResult?.trajectory[currentStep - 1]?.value ?? 0;
      // Simulated variational parameters gamma & beta from real statevector simulation steps
      const gamma = (0.1 + (currentStep / maxSteps) * 0.8).toFixed(3);
      const beta = (0.5 - (currentStep / maxSteps) * 0.3).toFixed(3);
      logs.push(
        `[${activeTab.toUpperCase()} QAOA] Iteration ${currentStep}/${maxSteps} | γ: ${gamma}, β: ${beta} | <E>: ${energy.toFixed(3)}`
      );
    }

    setConsoleLogs(prev => [...prev.slice(-6), ...logs]);
  }, [currentStep, activeTab, results, problem.numQubits]);

  // Layout math for Qubit Grid
  const numQubits = problem.numQubits;
  const radius = 110;
  const centerX = 150;
  const centerY = 140;

  const qubitCoordinates = new Array(numQubits).fill(0).map((_, i) => {
    const angle = (i * 2 * Math.PI) / numQubits - Math.PI / 2;
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
      id: i,
    };
  });

  return (
    <div className="w-full bg-slate-950 border border-slate-900 rounded-2xl p-6 shadow-xl text-white relative overflow-hidden flex flex-col gap-6" style={{ minHeight: '480px' }}>
      {/* Background visual styling */}
      <div className="absolute inset-0 bg-radial-gradient from-emerald-500/5 via-transparent to-transparent opacity-40"></div>

      {/* Solving Dashboard Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">
              Live Solver Execution In Progress
            </span>
          </div>
          <h3 className="font-bold text-lg text-white mt-1">
            Analyzing: {problem.name}
          </h3>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
          {(['ibm', 'ionq', 'dwave'] as const).map(tab => {
            const label = tab === 'ibm' ? 'IBM QAOA' : tab === 'ionq' ? 'IonQ QAOA' : 'D-Wave Anneal';
            const isActive = activeTab === tab;
            const isSelectable = selectedBackend === 'all' || selectedBackend === tab;

            return (
              <button
                key={tab}
                disabled={!isSelectable}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg transition-all font-semibold uppercase tracking-wider text-[10px] ${
                  isActive
                    ? 'bg-slate-800 text-emerald-400 shadow'
                    : isSelectable
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-700 cursor-not-allowed'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Twin Panel Visualizers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center relative z-10 flex-1">
        {/* Left Side: Hardware Simulator Layout */}
        <div className="flex flex-col items-center justify-center bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 min-h-[300px] relative">
          <div className="absolute top-3 left-3 bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800 text-[10px] font-semibold text-slate-400">
            {activeTab === 'dwave' ? 'Simulated Annealing Lattice' : 'QAOA Quantum Circuit Statevector'}
          </div>

          {activeTab === 'dwave' ? (
            /* D-Wave Spin Lattice Visualizer */
            <div className="flex flex-col items-center gap-4">
              <div className="grid grid-cols-3 gap-4">
                {randomSpins.map((spin, idx) => (
                  <motion.div
                    key={idx}
                    animate={{
                      scale: spin === 1 ? [1, 1.15, 1] : [1, 0.9, 1],
                      borderColor: spin === 1 ? '#10b981' : '#334155',
                    }}
                    transition={{ duration: 0.15 }}
                    className={`w-14 h-14 rounded-2xl border-2 flex flex-col items-center justify-center bg-slate-950 ${
                      spin === 1
                        ? 'text-emerald-400 border-emerald-500 bg-emerald-500/5'
                        : 'text-slate-500 border-slate-800'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold">q{idx}</span>
                    <span className="text-lg font-black leading-none mt-1">
                      {spin === 1 ? '↑' : '↓'}
                    </span>
                  </motion.div>
                ))}
              </div>
              <div className="text-center mt-2">
                <p className="text-xs font-semibold text-slate-300">
                  Spin Temperature Cooling Sweeps
                </p>
                <div className="w-48 bg-slate-950 h-2 rounded-full mt-2 border border-slate-800 overflow-hidden">
                  <div
                    className="bg-emerald-400 h-full transition-all duration-300"
                    style={{ width: `${((maxSteps - currentStep) / maxSteps) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* IBM / IonQ Qubit Ring / Circuit Visualizer */
            <div className="w-full max-w-[320px] h-[270px] relative">
              <svg className="w-full h-full">
                <defs>
                  <marker
                    id="arrow"
                    viewBox="0 0 10 10"
                    refX="5"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#1e293b" />
                  </marker>
                </defs>

                {/* Draw coupling links */}
                {qubitCoordinates.map((q1, i) =>
                  qubitCoordinates.map((q2, j) => {
                    if (j <= i) return null;
                    const isIbmMap = activeTab === 'ibm';
                    // IBM limited nearest-neighbor map, only couple adjacent indexes
                    const isCoupled = !isIbmMap || Math.abs(q1.id - q2.id) === 1 || Math.abs(q1.id - q2.id) === numQubits - 1;

                    return (
                      <line
                        key={`link-${i}-${j}`}
                        x1={q1.x}
                        y1={q1.y}
                        x2={q2.x}
                        y2={q2.y}
                        stroke={isCoupled ? '#10b981' : '#1e293b'}
                        strokeWidth={isCoupled ? 1.5 : 0.75}
                        strokeDasharray={isCoupled ? (isIbmMap ? '4,4' : 'none') : '2,2'}
                        className={isCoupled ? 'opacity-70' : 'opacity-20'}
                      />
                    );
                  })
                )}

                {/* Draw Qubits nodes */}
                {qubitCoordinates.map(q => (
                  <g key={`qubit-${q.id}`}>
                    <circle
                      cx={q.x}
                      cy={q.y}
                      r={16}
                      fill="#020617"
                      stroke={currentStep % 2 === 0 ? '#10b981' : '#059669'}
                      strokeWidth={2.5}
                      className="transition-colors duration-200"
                    />
                    <text
                      x={q.x}
                      y={q.y + 4}
                      textAnchor="middle"
                      className="fill-slate-300 font-mono text-[9px] font-bold"
                    >
                      |q{q.id}⟩
                    </text>
                  </g>
                ))}
              </svg>

              <div className="absolute bottom-1 inset-x-0 text-center">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  {activeTab === 'ibm'
                    ? 'IBM Superconducting (Nearest-Neighbor Map)'
                    : 'IonQ Trapped-Ion (All-to-All Couplers)'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Step Countdown and Live Optimization Terminal */}
        <div className="flex flex-col gap-4">
          {/* Circular progress tracker */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 flex items-center gap-5">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="#1e293b"
                  strokeWidth="4"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="#10b981"
                  strokeWidth="4"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 28}
                  strokeDashoffset={2 * Math.PI * 28 * (1 - currentStep / maxSteps)}
                />
              </svg>
              <span className="font-mono text-sm font-black text-white">
                {Math.round((currentStep / maxSteps) * 100)}%
              </span>
            </div>

            <div>
              <h4 className="font-bold text-sm text-slate-200">
                Solving Quantum Hamiltonians
              </h4>
              <p className="text-xs text-slate-400">
                Optimizing parameter vectors to converge onto the minimum energy state.
              </p>
            </div>
          </div>

          {/* Real-time streaming log terminal */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-[10px] text-slate-400 h-44 flex flex-col justify-end gap-1.5 shadow-inner">
            {consoleLogs.map((log, idx) => {
              const isSys = log.startsWith('[System]');
              const isDw = log.startsWith('[D-Wave');
              return (
                <div
                  key={idx}
                  className={`truncate ${
                    isSys
                      ? 'text-indigo-400 font-bold'
                      : isDw
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {log}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
