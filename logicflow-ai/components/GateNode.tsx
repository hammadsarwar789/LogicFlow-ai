import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { 
  CircleDot, Minus, Zap, Plus, X, 
  ArrowRight, Radio, Square
} from 'lucide-react';

export type GateType = 'AND' | 'OR' | 'XOR' | 'NOT' | 'NAND' | 'NOR' | 'XNOR' | 'BUFFER' | 'INPUT' | 'OUTPUT';

interface GateNodeData {
  label: string;
  gateType: GateType;
  inputs?: number[];
  output?: number;
  inputCount?: number;
  value?: number;
}

const GateIcon = ({ type, size = 24 }: { type: GateType; size?: number }) => {
  const iconClass = `text-current`;
  switch (type) {
    case 'AND':
      return <span className="font-bold text-lg">&</span>;
    case 'OR':
      return <span className="font-bold text-lg">≥1</span>;
    case 'XOR':
      return <span className="font-bold text-lg">=1</span>;
    case 'NOT':
      return <span className="font-bold text-lg">1</span>;
    case 'NAND':
      return <span className="font-bold text-lg">&</span>;
    case 'NOR':
      return <span className="font-bold text-lg">≥1</span>;
    case 'XNOR':
      return <span className="font-bold text-lg">=</span>;
    case 'BUFFER':
      return <ArrowRight size={size} className={iconClass} />;
    case 'INPUT':
      return <Radio size={size} className={iconClass} />;
    case 'OUTPUT':
      return <Square size={size} className={iconClass} />;
    default:
      return <Zap size={size} className={iconClass} />;
  }
};

const gateConfig: Record<GateType, { color: string; bgColor: string; symbol: string }> = {
  AND: { 
    color: '#3b82f6', 
    bgColor: 'rgba(59, 130, 246, 0.15)',
    symbol: '&'
  },
  OR: { 
    color: '#10b981', 
    bgColor: 'rgba(16, 185, 129, 0.15)',
    symbol: '≥1'
  },
  XOR: { 
    color: '#f59e0b', 
    bgColor: 'rgba(245, 158, 11, 0.15)',
    symbol: '=1'
  },
  NOT: { 
    color: '#ef4444', 
    bgColor: 'rgba(239, 68, 68, 0.15)',
    symbol: '1'
  },
  NAND: { 
    color: '#8b5cf6', 
    bgColor: 'rgba(139, 92, 246, 0.15)',
    symbol: '&'
  },
  NOR: { 
    color: '#ec4899', 
    bgColor: 'rgba(236, 72, 153, 0.15)',
    symbol: '≥1'
  },
  XNOR: { 
    color: '#14b8a6', 
    bgColor: 'rgba(20, 184, 166, 0.15)',
    symbol: '='
  },
  BUFFER: { 
    color: '#6366f1', 
    bgColor: 'rgba(99, 102, 241, 0.15)',
    symbol: '1'
  },
  INPUT: { 
    color: '#22c55e', 
    bgColor: 'rgba(34, 197, 94, 0.15)',
    symbol: 'I'
  },
  OUTPUT: { 
    color: '#f97316', 
    bgColor: 'rgba(249, 115, 22, 0.15)',
    symbol: 'O'
  },
};

export function GateNode({ data, selected }: NodeProps) {
  const nodeData = (data as any)?.data || (data as any);
  const gateType = (nodeData.gateType || nodeData.label?.toUpperCase() || 'AND') as GateType;
  const config = gateConfig[gateType] || gateConfig.AND;
  // INPUT nodes have inputCount = 0, OUTPUT nodes have inputCount = 1
  const inputCount = nodeData.inputCount !== undefined 
    ? nodeData.inputCount 
    : (gateType === 'INPUT' ? 0 : 
       gateType === 'OUTPUT' ? 1 :
       gateType === 'NOT' || gateType === 'BUFFER' ? 1 : 2);
  const output = nodeData.output ?? (nodeData.value ?? 0);
  const inputs = nodeData.inputs || [];
  const isInputNode = gateType === 'INPUT';
  const isOutputNode = gateType === 'OUTPUT';

  return (
    <div
      className={`px-4 py-3 rounded-xl border-2 transition-all min-w-[120px] ${
        selected ? 'border-yellow-400 shadow-lg shadow-yellow-400/20' : 'border-slate-600'
      } ${isInputNode ? 'cursor-pointer hover:scale-105' : ''}`}
      style={{ 
        background: `linear-gradient(135deg, ${config.bgColor}, rgba(30, 41, 59, 0.8))`,
        borderColor: selected ? config.color : config.color + '60'
      }}
      title={isInputNode ? 'Click to toggle input (0/1)' : ''}
    >
      {/* Input Handles - Only show if inputCount > 0 */}
      {inputCount > 0 && (
        <div className="flex flex-col gap-2 mb-2">
          {Array.from({ length: inputCount }).map((_, idx) => (
            <Handle
              key={`input-${idx}`}
              type="target"
              position={Position.Left}
              id={`input-${idx}`}
              style={{ 
                top: `${(idx + 1) * (100 / (inputCount + 1))}%`,
                background: inputs[idx] === 1 ? '#22c55e' : '#64748b',
                width: '12px',
                height: '12px',
                border: '2px solid white'
              }}
            />
          ))}
        </div>
      )}

      {/* Gate Content */}
      <div className="flex flex-col items-center gap-1">
        <div style={{ color: config.color }} className="flex items-center justify-center h-8">
          <GateIcon type={gateType} size={24} />
        </div>
        <div className="text-xs font-bold uppercase tracking-wider" style={{ color: config.color }}>
          {nodeData.label || gateType}
        </div>
        <div className="text-[10px] text-slate-400 font-mono">
          {config.symbol}
        </div>
        {(output !== undefined || isInputNode) && (
          <div className={`text-xs font-bold mt-1 px-2 py-0.5 rounded ${
            (output ?? nodeData.value ?? 0) === 1 ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-400'
          }`}>
            {output !== undefined ? output : (nodeData.value ?? 0)}
          </div>
        )}
      </div>

      {/* Output Handle - Always show for all nodes */}
      <Handle
        type="source"
        position={Position.Right}
        id="output"
        style={{ 
          background: output === 1 ? '#22c55e' : '#64748b',
          width: '12px',
          height: '12px',
          border: '2px solid white',
          right: '-6px'
        }}
      />
      
      {/* Show current value for INPUT nodes */}
      {isInputNode && (
        <div className="mt-2 text-center">
          <div className={`text-2xl font-bold px-4 py-2 rounded-lg ${
            (nodeData.value ?? output) === 1 
              ? 'bg-green-500/30 text-green-400 border-2 border-green-500' 
              : 'bg-slate-700 text-slate-400 border-2 border-slate-600'
          }`}>
            {(nodeData.value ?? output) === 1 ? '1' : '0'}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Click to toggle</div>
        </div>
      )}
      
      {/* Show output value for OUTPUT nodes */}
      {isOutputNode && (
        <div className="mt-2 text-center">
          <div className={`text-2xl font-bold px-4 py-2 rounded-lg ${
            output === 1 
              ? 'bg-green-500/30 text-green-400 border-2 border-green-500' 
              : 'bg-slate-700 text-slate-400 border-2 border-slate-600'
          }`}>
            {output}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Output</div>
        </div>
      )}
    </div>
  );
}

