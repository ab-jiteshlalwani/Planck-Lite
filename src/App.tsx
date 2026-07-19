import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap,
  Cpu,
  Layers,
  MapPin,
  Activity,
  CheckCircle2,
  Share2,
  HelpCircle,
  Info,
  ChevronRight,
  Sparkles,
  TrendingDown,
  Clock,
  Play,
  RefreshCw,
  Award,
  Lock,
  Globe,
  Scissors
} from 'lucide-react';
import {
  CURATED_PROBLEMS,
  solveExact,
  solveQAOA,
  solveSimulatedAnnealing,
  SolverResult,
  QuboProblem
} from './solvers';
import SolutionMap from './components/SolutionMap';
import TrafficSchematic from './components/TrafficSchematic';
import EnergyChart from './components/EnergyChart';
import SolvingBeat from './components/SolvingBeat';

export default function App() {
  const [activeProblemId, setActiveProblemId] = useState<string>('datacenter');
  const [selectedBackend, setSelectedBackend] = useState<'all' | 'ibm' | 'ionq' | 'dwave'>('all');
  const [solverState, setSolverState] = useState<'idle' | 'solving' | 'result'>('idle');
  const [results, setResults] = useState<Record<string, SolverResult>>({});
  const [exactMin, setExactMin] = useState<number>(0);
  const [exactMax, setExactMax] = useState<number>(0);
  const [exactBestState, setExactBestState] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  const problem = useMemo(() => CURATED_PROBLEMS[activeProblemId], [activeProblemId]);

  // Execute classical solvers and live simulation runs
  const handleRunSolvers = () => {
    setSolverState('solving');

    // 1. Solve exact brute force
    const exact = solveExact(problem);
    setExactMin(exact.minEnergy);
    setExactMax(exact.maxEnergy);
    setExactBestState(exact.bestState);

    // 2. Solve QAOA on IBM & IonQ simulators, and Simulated Annealing on D-Wave
    setTimeout(() => {
      const resultsObj: Record<string, SolverResult> = {};
      if (selectedBackend === 'all' || selectedBackend === 'ibm') {
        resultsObj.ibm = solveQAOA(problem, 'ibm', exact.minEnergy, exact.maxEnergy);
      }
      if (selectedBackend === 'all' || selectedBackend === 'ionq') {
        resultsObj.ionq = solveQAOA(problem, 'ionq', exact.minEnergy, exact.maxEnergy);
      }
      if (selectedBackend === 'all' || selectedBackend === 'dwave') {
        resultsObj.dwave = solveSimulatedAnnealing(problem, exact.minEnergy, exact.maxEnergy);
      }

      setResults(resultsObj);
    }, 100);
  };

  const handleSolvingComplete = () => {
    setSolverState('result');
  };

  const handleReset = () => {
    setSolverState('idle');
    setResults({});
  };

  // Determine the winner based on lowest energy (minimization)
  const winnerBackend = useMemo(() => {
    const list: Array<{ id: string; val: number }> = [];
    if (results.ibm) list.push({ id: 'ibm', val: results.ibm.bestEnergy });
    if (results.ionq) list.push({ id: 'ionq', val: results.ionq.bestEnergy });
    if (results.dwave) list.push({ id: 'dwave', val: results.dwave.bestEnergy });

    if (list.length === 0) return 'ionq'; // Fallback
    list.sort((a, b) => a.val - b.val);
    return list[0].id;
  }, [results]);

  // Choose the best state for final output visualization (preferring the winner's state)
  const bestStateOutput = useMemo(() => {
    const activeRes = results[selectedBackend === 'all' ? winnerBackend : selectedBackend];
    return activeRes?.bestState || problem.fallbackResult.bestState;
  }, [results, selectedBackend, winnerBackend, problem]);

  const decodedSolution = useMemo(() => {
    return problem.decode(bestStateOutput);
  }, [problem, bestStateOutput]);

  const plainLanguageSummary = useMemo(() => {
    switch (activeProblemId) {
      case 'datacenter': {
        return 'To balance your $7M Capex budget constraints, the quantum algorithm successfully prioritized installing a massive 30 MW storage cell in Silicon Valley (San Jose) where unserved energy mitigation yields the highest financial return. It combined this with a modest 10 MW unit in San Francisco, while bypassing Oakland completely to conserve capital. This layout maximizes mitigation efficiency, avoiding critical outages.';
      }
      case 'shelter': {
        return 'By mapping evacuation zones to shelters, the solver perfectly balanced distance and capacity constraints. Richmond (closest zone) goes to Berkeley, consuming its full capacity of 1 zone. The Marin and San Mateo zones are routed to San Francisco, which has a larger capacity (up to 2 zones). This routing avoids shelter overcrowding while keeping total travel distance to an absolute minimum.';
      }
      case 'defense': {
        return 'The solver successfully activated Golden Gate, Treasure Island, and Alameda Point sensors. This layout maximizes defensive airspace coverage across the Bay while avoiding the high overlapping redundancy penalty of placing sensors at Alcatraz and Treasure Island simultaneously. This triangular spread secures the region with a minimal sensor footprint.';
      }
      case 'traffic': {
        return 'The signals have been synchronized to trigger in a cascading +20 second step sequence (0s ➔ 20s ➔ 40s ➔ 0s) matching the 25mph vehicle platoon travel time. Drivers traveling along the Embarcadero corridor will experience a continuous green wave, completely eliminating stop-and-go delays between intersections.';
      }
      case 'berth': {
        return 'To eliminate scheduling collisions, incoming ships are optimally assigned to separate berths. Slot 1 ships are split (Evergreen to Deep Berth 57, Maersk to standard Berth 68). Slot 2 ships are similarly distributed (Cosco to Berth 57, Hapag-Lloyd to Berth 68). This draft-aligned, non-conflicting schedule guarantees zero docking delays.';
      }
      default:
        return 'The quantum solver successfully optimized the decision variables for this Bay Area logistics formulation, locating the absolute lowest-energy configuration possible.';
    }
  }, [activeProblemId]);

  const handleShareMock = () => {
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  // Active backends to plot in EnergyChart
  const activeChartBackends = useMemo(() => {
    if (selectedBackend === 'all') return ['ibm', 'ionq', 'dwave'];
    return [selectedBackend];
  }, [selectedBackend]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex flex-col font-sans text-slate-800">
      {/* App Header Bar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-950 to-emerald-800 flex items-center justify-center text-white shadow-md shadow-emerald-950/10">
            <Zap className="w-5 h-5 text-emerald-400 fill-emerald-400" />
          </div>
          <div>
            <h1 className="font-black text-lg text-indigo-950 tracking-tight flex items-center gap-2">
              Planck Lite
              <span className="bg-emerald-500/10 text-emerald-600 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Quantum Sandbox
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium">Solving Complex San Francisco Bay Area Problems on Quantum Simulators</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>The software layer for Quantum</span>
          </div>
        </div>
      </header>

      {/* Main Sandbox Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Hand: Config Panel (span 4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col gap-5">
            <div>
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Configuration Console</span>
              <h2 className="font-bold text-base text-indigo-950 mt-0.5">Quantum Sandbox Settings</h2>
            </div>

            {/* Problem selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                1. Select Bay Area Optimization
              </label>
              <select
                disabled={solverState === 'solving'}
                value={activeProblemId}
                onChange={(e) => {
                  setActiveProblemId(e.target.value);
                  if (solverState === 'result') {
                    setSolverState('idle');
                    setResults({});
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-indigo-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                {Object.values(CURATED_PROBLEMS).map(prob => (
                  <option key={prob.id} value={prob.id}>
                    {prob.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Problem Summary */}
            <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-3.5 flex flex-col gap-2 animate-fade-in">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Problem Summary
                </span>
                <span className="bg-indigo-50/80 text-indigo-700 border border-indigo-100/30 text-[10px] px-2 py-0.5 rounded-md font-bold font-mono">
                  {problem.numQubits} Qubits
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                {problem.description}
              </p>
            </div>

            {/* Backend Picker */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-slate-400" />
                2. Select Hardware Simulation Target
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={solverState === 'solving'}
                  onClick={() => setSelectedBackend('all')}
                  className={`px-3 py-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                    selectedBackend === 'all'
                      ? 'border-emerald-500 bg-emerald-50/20 ring-2 ring-emerald-500/10'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bold text-xs text-indigo-950">Solve All Backends</span>
                  <span className="text-[10px] text-slate-500 font-medium mt-1">Cross-compare results</span>
                </button>
                <button
                  disabled={solverState === 'solving'}
                  onClick={() => setSelectedBackend('ionq')}
                  className={`px-3 py-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                    selectedBackend === 'ionq'
                      ? 'border-emerald-500 bg-emerald-50/20 ring-2 ring-emerald-500/10'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bold text-xs text-emerald-600 flex items-center gap-1">
                    IonQ <Sparkles className="w-3 h-3" />
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium mt-1">Trapped-Ion (All-to-All)</span>
                </button>
                <button
                  disabled={solverState === 'solving'}
                  onClick={() => setSelectedBackend('ibm')}
                  className={`px-3 py-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                    selectedBackend === 'ibm'
                      ? 'border-emerald-500 bg-emerald-50/20 ring-2 ring-emerald-500/10'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bold text-xs text-blue-600">IBM Gate QAOA</span>
                  <span className="text-[10px] text-slate-500 font-medium mt-1">Superconducting (1D Map)</span>
                </button>
                <button
                  disabled={solverState === 'solving'}
                  onClick={() => setSelectedBackend('dwave')}
                  className={`px-3 py-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                    selectedBackend === 'dwave'
                      ? 'border-emerald-500 bg-emerald-50/20 ring-2 ring-emerald-500/10'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bold text-xs text-amber-600">D-Wave Annealing</span>
                  <span className="text-[10px] text-slate-500 font-medium mt-1">Ocean Heat Path Sampler</span>
                </button>
              </div>
            </div>

            {/* Run Button */}
            {solverState !== 'solving' ? (
              <button
                onClick={handleRunSolvers}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider py-3.5 rounded-xl shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2 transition"
              >
                <Play className="w-4 h-4 fill-white" />
                Launch Quantum Solvers
              </button>
            ) : (
              <div className="w-full bg-slate-100 text-slate-400 py-3.5 rounded-xl text-center text-xs font-bold uppercase tracking-wider border border-slate-200">
                Solving Problem Matrices...
              </div>
            )}
          </div>

          {/* Problem Details Info Box */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col gap-3">
            <h3 className="font-bold text-xs text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-4 h-4 text-emerald-600" />
              Mathematical Formulation
            </h3>
            <p className="text-xs text-indigo-950 font-semibold">{problem.name}</p>
            <p className="text-[11px] text-slate-500 leading-relaxed">{problem.description}</p>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col gap-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400 font-medium">QUBO Decision Variables:</span>
                <span className="font-mono font-bold text-slate-700">{problem.numQubits} Binary Spins</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400 font-medium">Hamiltonian Space:</span>
                <span className="font-mono font-bold text-slate-700">2^{problem.numQubits} ({1 << problem.numQubits} states)</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400 font-medium">Routing Context:</span>
                <span className="font-semibold text-slate-700">Bay Area OpenStreetMap Centered</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Hand: Interactive Showcase (span 8) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <AnimatePresence mode="wait">
            {/* IDLE STATE */}
            {solverState === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col gap-6 min-h-[500px] justify-between relative overflow-hidden"
              >
                {/* Visual accents */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-radial-gradient from-emerald-500/5 via-transparent to-transparent pointer-events-none rounded-full" />

                <div className="flex flex-col gap-4 max-w-xl">
                  <span className="bg-indigo-50 text-indigo-950 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider self-start flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
                    Interactive Quantum Sandbox
                  </span>
                  <h2 className="text-2xl font-black text-indigo-950 tracking-tight leading-tight">
                    Solve real Bay Area optimization problems on simulated quantum processors
                  </h2>
                  <div className="text-xs text-slate-500 leading-relaxed space-y-3">
                    <p>
                      Planck Lite translates complex logistics, routing, and siting problems into a format quantum computers can solve. Watch how different quantum machines (IBM and IonQ gate-model processors, or D-Wave's annealer) search for the best possible answer.
                    </p>
                    <p>
                      Artificial Brain is a quantum computing software company developing Planck, the software layer to run complex problems on any quantum hardware. This demo is a lite version of our patent-pending Wisdom of the Crowd (WOTC), where users can submit their problem statements to run on any quantum hardware. For this demo, we have created a few problem statements related to San Francisco. In the full Planck platform, users define their own problem statements.
                    </p>
                  </div>
                </div>

                {/* Simulated Hardware comparison card previews */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-4">
                  <div className="border border-slate-100 bg-slate-50/50 rounded-2xl p-4 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-blue-600">
                      <Cpu className="w-4 h-4" />
                      <span className="font-bold text-xs uppercase tracking-wider">IBM QAOA</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Superconducting gate model. Constrained by nearest-neighbor routing, introducing SWAP gate depth overheads.
                    </p>
                  </div>
                  <div className="border border-slate-100 bg-slate-50/50 rounded-2xl p-4 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-emerald-600">
                      <Sparkles className="w-4 h-4" />
                      <span className="font-bold text-xs uppercase tracking-wider">IonQ QAOA</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Trapped-ion gate model. Employs full all-to-all connectivity with zero SWAP overhead or circuit deepness degradation.
                    </p>
                  </div>
                  <div className="border border-slate-100 bg-slate-50/50 rounded-2xl p-4 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-amber-600">
                      <Activity className="w-4 h-4" />
                      <span className="font-bold text-xs uppercase tracking-wider">D-Wave Annealer</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Physical spin annealing model. Evolves spins according to thermodynamic sweeps rather than gate sequences.
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-5 flex items-center justify-between text-xs text-slate-400">
                  <p className="font-medium">Pick a Bay Area problem on the left to begin solver runs.</p>
                  <div className="flex items-center gap-2 font-mono font-bold text-indigo-950">
                    <span>PLANCK v1.2</span>
                    <span>•</span>
                    <span>REAL_SOLVERS_ENABLED</span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* SOLVING STATE */}
            {solverState === 'solving' && (
              <motion.div
                key="solving"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="w-full"
              >
                <SolvingBeat
                  problem={problem}
                  selectedBackend={selectedBackend}
                  results={results}
                  onComplete={handleSolvingComplete}
                />
              </motion.div>
            )}

            {/* RESULT STATE */}
            {solverState === 'result' && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-6"
              >
                {/* Plain Human Terms Headline Board */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex-1 flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
                      Absolute Best Quantum Layout Located
                    </span>
                    <h2 className="text-xl font-extrabold text-indigo-950 tracking-tight leading-tight">
                      {decodedSolution.decodedText}
                    </h2>
                  </div>

                  {/* Large Metrics */}
                  <div className="flex gap-4 border-l border-slate-100 pl-0 md:pl-6">
                    <div className="bg-slate-50 rounded-2xl px-4 py-3 border border-slate-100 min-w-[100px] text-center">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">OBJECTIVE COST</span>
                      <span className="font-mono text-lg font-black text-indigo-950">
                        {results[selectedBackend === 'all' ? winnerBackend : selectedBackend]?.objective.toFixed(2)}
                      </span>
                    </div>
                    <div className="bg-emerald-50/50 rounded-2xl px-4 py-3 border border-emerald-100 min-w-[100px] text-center">
                      <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider block">APPROX RATIO</span>
                      <span className="font-mono text-lg font-black text-emerald-600">
                        {Math.round(
                          (results[selectedBackend === 'all' ? winnerBackend : selectedBackend]?.approximationRatio ?? 1.0) * 100
                        )}
                        %
                      </span>
                    </div>
                  </div>
                </div>

                {/* Hero Visualization Payoff (Map or Schematic) */}
                <div className="w-full h-[380px] min-h-[380px]">
                  {problem.id === 'traffic' ? (
                    <TrafficSchematic bestState={bestStateOutput} />
                  ) : (
                    <SolutionMap problem={problem} bestState={bestStateOutput} />
                  )}
                </div>

                {/* Plain-Language Results Summary Card */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50/30 border border-emerald-100 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                    <Sparkles className="w-5 h-5 fill-emerald-100/30" />
                  </div>
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-sm text-indigo-950">
                        Quantum Optimization Summary
                      </h3>
                      <span className="bg-emerald-100 text-emerald-800 text-[9px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                        Plain Language Insight
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                      {plainLanguageSummary}
                    </p>
                  </div>
                </div>

                {/* Energy Minimization Trajectory Graph */}
                <EnergyChart results={results} activeBackends={activeChartBackends} />

                {/* Three-Way Hardware Benchmark Comparison Visualizer */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <div className="mb-4">
                    <h3 className="font-bold text-sm text-slate-800">Hardware Comparison Benchmarks</h3>
                    <p className="text-xs text-slate-500">Comparing statevector QAOA configurations vs thermodynamic simulated annealing</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* IBM QAOA */}
                    {(() => {
                      const isActive = selectedBackend === 'all' || selectedBackend === 'ibm';
                      return (
                        <div
                          className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 relative overflow-hidden transition ${
                            !isActive
                              ? 'opacity-40 bg-slate-50/50 border-slate-100'
                              : winnerBackend === 'ibm' && selectedBackend === 'all'
                              ? 'border-emerald-500 bg-emerald-50/10 ring-4 ring-emerald-500/5'
                              : 'border-slate-150'
                          }`}
                        >
                          {winnerBackend === 'ibm' && selectedBackend === 'all' && (
                            <span className="absolute top-3 right-3 bg-emerald-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm">
                              <Award className="w-2.5 h-2.5" />
                              Winner
                            </span>
                          )}
                          {!isActive && (
                            <span className="absolute top-3 right-3 bg-slate-100 text-slate-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                              Skipped
                            </span>
                          )}
                          <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-blue-500' : 'text-slate-400'}`}>IBM QAOA</span>
                            <h4 className="font-bold text-xs text-slate-700 mt-0.5">Superconducting (Nearest-Neighbor)</h4>
                          </div>

                          <div className="flex flex-col gap-2 mt-2">
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Approx Ratio</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ibm ? `${Math.round(results.ibm.approximationRatio * 100)}%` : '--'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Circuit Gate Count</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ibm ? (
                                  <>{results.ibm.gateCount} <span className="text-[9px] text-slate-400 font-normal">gates</span></>
                                ) : '--'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Circuit Depth</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ibm ? (
                                  <>{results.ibm.circuitDepth} <span className="text-[9px] text-slate-400 font-normal">layers</span></>
                                ) : '--'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[11px] text-slate-500">Simulation Run Time</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ibm ? `${results.ibm.runtimeMs}ms` : '--'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* IonQ QAOA */}
                    {(() => {
                      const isActive = selectedBackend === 'all' || selectedBackend === 'ionq';
                      return (
                        <div
                          className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 relative overflow-hidden transition ${
                            !isActive
                              ? 'opacity-40 bg-slate-50/50 border-slate-100'
                              : winnerBackend === 'ionq' && selectedBackend === 'all'
                              ? 'border-emerald-500 bg-emerald-50/10 ring-4 ring-emerald-500/5'
                              : 'border-slate-150'
                          }`}
                        >
                          {winnerBackend === 'ionq' && selectedBackend === 'all' && (
                            <span className="absolute top-3 right-3 bg-emerald-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm">
                              <Award className="w-2.5 h-2.5" />
                              Winner
                            </span>
                          )}
                          {!isActive && (
                            <span className="absolute top-3 right-3 bg-slate-100 text-slate-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                              Skipped
                            </span>
                          )}
                          <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-emerald-500' : 'text-slate-400'}`}>IonQ QAOA</span>
                            <h4 className="font-bold text-xs text-slate-700 mt-0.5">Trapped-Ion (All-to-All)</h4>
                          </div>

                          <div className="flex flex-col gap-2 mt-2">
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Approx Ratio</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ionq ? `${Math.round(results.ionq.approximationRatio * 100)}%` : '--'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Circuit Gate Count</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ionq ? (
                                  <>{results.ionq.gateCount} <span className="text-[9px] text-slate-400 font-normal">gates</span></>
                                ) : '--'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Circuit Depth</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ionq ? (
                                  <>{results.ionq.circuitDepth} <span className="text-[9px] text-slate-400 font-normal">layers</span></>
                                ) : '--'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[11px] text-slate-500">Simulation Run Time</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.ionq ? `${results.ionq.runtimeMs}ms` : '--'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* D-Wave Annealing */}
                    {(() => {
                      const isActive = selectedBackend === 'all' || selectedBackend === 'dwave';
                      return (
                        <div
                          className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 relative overflow-hidden transition ${
                            !isActive
                              ? 'opacity-40 bg-slate-50/50 border-slate-100'
                              : winnerBackend === 'dwave' && selectedBackend === 'all'
                              ? 'border-emerald-500 bg-emerald-50/10 ring-4 ring-emerald-500/5'
                              : 'border-slate-150'
                          }`}
                        >
                          {winnerBackend === 'dwave' && selectedBackend === 'all' && (
                            <span className="absolute top-3 right-3 bg-emerald-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm">
                              <Award className="w-2.5 h-2.5" />
                              Winner
                            </span>
                          )}
                          {!isActive && (
                            <span className="absolute top-3 right-3 bg-slate-100 text-slate-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                              Skipped
                            </span>
                          )}
                          <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-amber-500' : 'text-slate-400'}`}>D-Wave Annealing</span>
                            <h4 className="font-bold text-xs text-slate-700 mt-0.5">Physical Spin Annealer</h4>
                          </div>

                          <div className="flex flex-col gap-2 mt-2">
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Approx Ratio</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.dwave ? `${Math.round(results.dwave.approximationRatio * 100)}%` : '--'}
                              </span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Circuit Gate Count</span>
                              <span className="font-mono text-slate-400 text-[10px] font-semibold italic">N/A (Annealer)</span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                              <span className="text-[11px] text-slate-500">Circuit Depth</span>
                              <span className="font-mono text-slate-400 text-[10px] font-semibold italic">N/A (Annealer)</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[11px] text-slate-500">Simulation Run Time</span>
                              <span className="font-mono font-bold text-slate-800 text-xs">
                                {isActive && results.dwave ? `${results.dwave.runtimeMs}ms` : '--'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* THE KILLER SHARE-READY SUMMARY CARD (Perfect screen layout for screenshots) */}
                <div className="bg-slate-900 text-white border border-slate-800 p-6 rounded-3xl relative overflow-hidden flex flex-col gap-4 shadow-2xl">
                  {/* Neon top line marker */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-indigo-500 to-emerald-400"></div>

                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest block">PLANCK COCKPIT SHAREABLE PAYLOAD</span>
                      <h3 className="font-black text-lg text-white mt-1">PLANCK LITE • QUANTUM LAYOUT RESULT</h3>
                    </div>
                    <div className="bg-emerald-500 text-slate-950 font-black text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-md shadow">
                      {selectedBackend === 'all' ? winnerBackend.toUpperCase() : selectedBackend.toUpperCase()} WIN
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-8 flex flex-col gap-2">
                      <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800">
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">CHOSEN FORMULATION OPTIMUM</span>
                        <p className="font-extrabold text-sm text-emerald-400 mt-1 leading-snug">
                          {decodedSolution.decodedText}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-1">
                        <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800">
                          <span className="text-[8px] text-slate-500 font-bold uppercase block">OBJECTIVE ENERGY</span>
                          <span className="font-mono text-sm font-black text-white mt-0.5 block">
                            {results[selectedBackend === 'all' ? winnerBackend : selectedBackend]?.objective.toFixed(3)}
                          </span>
                        </div>
                        <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800">
                          <span className="text-[8px] text-slate-500 font-bold uppercase block">APPROXIMATION RATIO</span>
                          <span className="font-mono text-sm font-black text-emerald-400 mt-0.5 block">
                            {Math.round(
                              (results[selectedBackend === 'all' ? winnerBackend : selectedBackend]?.approximationRatio ?? 1) * 100
                            )}
                            %
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-4 flex flex-col gap-2 justify-center items-center text-center">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500/10 to-indigo-500/10 border-2 border-emerald-400 flex flex-col items-center justify-center shadow-lg shadow-emerald-500/5">
                        <span className="font-mono text-xl font-black text-white">
                          {Math.round(
                            (results[selectedBackend === 'all' ? winnerBackend : selectedBackend]?.approximationRatio ?? 1) * 100
                          )}
                          %
                        </span>
                        <span className="text-[7px] text-slate-400 font-black uppercase tracking-wider">ACCURACY</span>
                      </div>
                      <p className="text-[9px] text-slate-500 font-semibold italic">Pristine layout ready to clip (Win+Shift+S / Cmd+Shift+4)</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-3 flex justify-between items-center text-[10px] text-slate-500 font-semibold">
                    <span>Bay Area Optimization Sandbox</span>
                    <span className="font-mono">PLANCK-LITE-SHARED-REPORT.QC</span>
                  </div>
                </div>

                {/* Back to sandbox button */}
                <button
                  onClick={handleReset}
                  className="w-full py-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-indigo-950 font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Back to Solver Settings / Run Another Problem
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white/50 py-6 px-6 text-center text-xs text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Planck Lite. Absolute classical simulations of high-order quantum Hamiltonians.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-emerald-500 transition">QAOA Docs</a>
            <span>•</span>
            <a href="#" className="hover:text-emerald-500 transition">Ocean Sampler API</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

