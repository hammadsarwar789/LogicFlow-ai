import React from 'react';
import { Play, Square, RotateCcw } from 'lucide-react';

interface SimulationControlsProps {
  simulationMode: boolean;
  onToggleSimulation: () => void;
  onResetSimulation?: () => void;
  disabled?: boolean;
}

export function SimulationControls({ 
  simulationMode, 
  onToggleSimulation,
  onResetSimulation,
  disabled = false 
}: SimulationControlsProps) {
  return (
    <div className="flex items-center gap-3">
      {/* Main Toggle Button */}
      <button
        onClick={onToggleSimulation}
        disabled={disabled}
        className={`
          px-4 py-2 rounded-lg flex items-center gap-2 
          transition-all font-medium relative overflow-hidden
          ${simulationMode
            ? 'bg-green-600 hover:bg-green-700 shadow-lg shadow-green-900/20'
            : 'bg-slate-700 hover:bg-slate-600'
          } 
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {simulationMode ? (
          <>
            <Square size={18} className="fill-current" />
            <span>Stop Simulation</span>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
          </>
        ) : (
          <>
            <Play size={18} className="fill-current" />
            <span>Start Simulation</span>
          </>
        )}
      </button>

      {/* Reset Button - Only show when simulation is active */}
      {simulationMode && onResetSimulation && (
        <button
          onClick={onResetSimulation}
          disabled={disabled}
          className={`
            px-4 py-2 rounded-lg flex items-center gap-2 
            transition-all font-medium
            bg-slate-700 hover:bg-slate-600
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          title="Reset all inputs to 0"
        >
          <RotateCcw size={18} />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}