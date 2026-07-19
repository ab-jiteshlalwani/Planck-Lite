import { motion } from 'motion/react';

interface TrafficSchematicProps {
  bestState: string;
}

export default function TrafficSchematic({ bestState }: TrafficSchematicProps) {
  // Parse offsets from the 8-qubit state:
  // Signal 0: x0 (20s), x1 (40s)
  // Signal 1: x2 (20s), x3 (40s)
  // Signal 2: x4 (20s), x5 (40s)
  // Signal 3: x6 (20s), x7 (40s)
  const offsets = [0, 1, 2, 3].map(i => {
    const off20 = bestState[2 * i] === '1';
    const off40 = bestState[2 * i + 1] === '1';
    if (off20 && off40) return -1; // Conflict
    if (off20) return 20;
    if (off40) return 40;
    return 0; // Default
  });

  const signalLocations = [
    { name: 'Bay St (Sig 0)', dist: '0m' },
    { name: 'Broadway (Sig 1)', dist: '250m' },
    { name: 'Washington (Sig 2)', dist: '500m' },
    { name: 'Mission (Sig 3)', dist: '750m' },
  ];

  // Perfect coordination is offsets: [0, 20, 40, 0] or [20, 40, 0, 20] or [40, 0, 20, 40]
  // Travel time from signal i to i+1 is exactly 20s.
  // Let's check coordination. A signal is coordinated with the previous one if:
  // offset_current - offset_prev == 20 (mod 60)
  const isCoordinatedWithPrev = offsets.map((off, idx) => {
    if (idx === 0) return true;
    const prevOff = offsets[idx - 1];
    if (off === -1 || prevOff === -1) return false;
    return (off - prevOff + 60) % 60 === 20;
  });

  // Calculate full green wave alignment: is the entire corridor perfectly synchronized?
  const isPerfectCorridor = isCoordinatedWithPrev.every(v => v);

  return (
    <div className="w-full flex flex-col justify-between bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl text-white relative overflow-hidden" style={{ minHeight: '340px' }}>
      {/* Visual background ambient grids */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:32px_32px] opacity-25"></div>

      {/* Header Info */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
        <div>
          <h4 className="font-bold text-sm text-emerald-400">Embarcadero Corridor Time-Space Progression</h4>
          <p className="text-xs text-slate-400">Platoon target speed: 25 mph | Travel time interval: 20s</p>
        </div>
        <div className="flex items-center gap-2">
          {isPerfectCorridor ? (
            <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              Perfect Green Wave Activated
            </span>
          ) : (
            <span className="bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-semibold px-2.5 py-1 rounded-full">
              Suboptimal (Platoon stops detected)
            </span>
          )}
        </div>
      </div>

      {/* Schematic Container */}
      <div className="relative z-10 flex-1 flex flex-col justify-center min-h-[160px] relative">
        {/* The green-wave platoon band (sweeps diagonally) */}
        {isPerfectCorridor && (
          <motion.div
            initial={{ opacity: 0.1, scaleY: 0.9 }}
            animate={{ opacity: [0.12, 0.22, 0.12], scaleY: 1.0 }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-x-0 h-16 bg-gradient-to-r from-emerald-500/20 via-emerald-400/40 to-emerald-500/20 rounded-full blur-xl pointer-events-none transform -rotate-6 z-0"
            style={{ transformOrigin: 'center' }}
          />
        )}

        {/* Horizontal corridor lane */}
        <div className="absolute left-0 right-0 h-2 bg-slate-800 rounded-full top-[50%] -translate-y-[50%] z-0 border border-slate-700/50">
          {/* Dash markings */}
          <div className="w-full h-full bg-[repeating-linear-gradient(90deg,transparent,transparent_8px,#f1f5f9_8px,#f1f5f9_16px)] opacity-30"></div>
        </div>

        {/* Signals along the corridor */}
        <div className="relative z-10 grid grid-cols-4 gap-4">
          {offsets.map((offset, idx) => {
            const loc = signalLocations[idx];
            const isCoordinated = isCoordinatedWithPrev[idx];
            const isCurrentConflict = offset === -1;

            return (
              <div key={idx} className="flex flex-col items-center">
                {/* Signal Light Standard */}
                <div className="relative flex flex-col items-center bg-slate-950 border border-slate-800 px-3 py-4 rounded-2xl shadow-xl z-20 w-full max-w-[120px]">
                  {/* Street Name */}
                  <span className="text-[9px] font-bold text-slate-400 truncate w-full text-center mb-2.5">
                    {loc.name.split(' (')[0]}
                  </span>

                  {/* Traffic Light Lens Group */}
                  <div className="flex flex-col gap-1.5 bg-black p-1.5 rounded-lg border border-slate-800 w-8 items-center shadow-inner">
                    {/* Red */}
                    <div
                      className={`w-4.5 h-4.5 rounded-full border transition-all duration-300 ${
                        isCurrentConflict
                          ? 'bg-red-500 border-red-400 animate-ping shadow-lg shadow-red-500/50'
                          : isCurrentConflict
                          ? 'bg-red-950 border-red-900/30'
                          : offset === 0 && !isCoordinated
                          ? 'bg-red-500 border-red-400 shadow-md shadow-red-500/30'
                          : (idx === 0 && offset === 20) || (idx === 1 && offset === 40) || (idx === 2 && offset === 0)
                          ? 'bg-red-500 border-red-400 shadow-md shadow-red-500/30'
                          : 'bg-red-950/80 border-slate-900'
                      }`}
                    />
                    {/* Yellow */}
                    <div
                      className={`w-4.5 h-4.5 rounded-full border transition-all duration-300 ${
                        isCurrentConflict
                          ? 'bg-amber-500 border-amber-400 shadow-lg'
                          : 'bg-amber-950/80 border-slate-900'
                      }`}
                    />
                    {/* Green */}
                    <div
                      className={`w-4.5 h-4.5 rounded-full border transition-all duration-300 ${
                        isCurrentConflict
                          ? 'bg-slate-900 border-slate-800'
                          : !isCurrentConflict && (isPerfectCorridor || (idx === 0 && offset === 0) || (idx === 1 && offset === 20) || (idx === 2 && offset === 40) || (idx === 3 && offset === 0))
                          ? 'bg-emerald-400 border-emerald-300 shadow-md shadow-emerald-400/80'
                          : 'bg-emerald-950/80 border-slate-900'
                      }`}
                    />
                  </div>

                  {/* Offset readout */}
                  <div className="mt-3 bg-slate-900 px-2 py-1 rounded border border-slate-800 w-full text-center">
                    <span className="font-mono text-[9px] text-emerald-400 font-bold block">
                      {isCurrentConflict ? 'CONFLICT' : `+${offset}s`}
                    </span>
                    <span className="text-[8px] text-slate-500 block uppercase font-semibold">OFFSET</span>
                  </div>
                </div>

                {/* Connection Line & Distance tag */}
                <span className="text-[9px] font-mono text-slate-500 mt-2">
                  {loc.dist}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Time-Space Diagonal Wave Graph Legend */}
      <div className="relative z-10 border-t border-slate-800 pt-3 flex flex-wrap justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-emerald-500 border border-emerald-400 shadow"></span>
            <span>Green Light Interval</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-red-500 border border-red-400 shadow"></span>
            <span>Red Light Stop</span>
          </div>
        </div>
        <span className="font-mono text-xs text-emerald-400/80">
          {isPerfectCorridor ? '✓ Phase coherence: +20s step / intersection' : '✗ Phase mismatch: delays expected'}
        </span>
      </div>
    </div>
  );
}
