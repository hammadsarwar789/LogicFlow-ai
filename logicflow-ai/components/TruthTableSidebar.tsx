import React, { useMemo } from 'react';
import { Table as TableIcon } from 'lucide-react';
import { generateTruthTable } from '@/utils/gateLogic';

interface TruthTableSidebarProps {
  selectedGate: string | null;
  nodes: any[];
  simulationMode: boolean;
}

export function TruthTableSidebar({ selectedGate, nodes, simulationMode }: TruthTableSidebarProps) {
  const truthTableData = useMemo(() => {
    if (!selectedGate) return [];
    const gateType = selectedGate.toUpperCase();
    const inputCount = nodes.find((n: any) =>
      (n.data?.gateType || n.data?.label || '').toUpperCase() === gateType
    )?.data?.inputCount || 2;
    return generateTruthTable(gateType, inputCount);
  }, [selectedGate, nodes]);

  if (!selectedGate || truthTableData.length === 0) {
    return null;
  }

  return (
    <aside className="w-96 bg-[#1e293b] border-l border-slate-800 p-6 flex flex-col gap-6 animate-in slide-in-from-right duration-500 overflow-y-auto">
      <div className="flex items-center gap-2 text-yellow-400 border-b border-slate-700 pb-4">
        <TableIcon size={20} />
        <h2 className="text-lg font-bold uppercase tracking-wider">
          {selectedGate} Truth Table
        </h2>
      </div>

      <div className="flex-1">
        <table className="w-full text-left border-collapse rounded-xl overflow-hidden shadow-2xl">
          <thead>
            <tr className="bg-slate-700/50 text-slate-400 text-xs uppercase tracking-tighter">
              {Array.from({ length: truthTableData[0]?.length - 1 || 2 }).map((_, idx) => (
                <th key={idx} className="p-3">
                  Input {String.fromCharCode(65 + idx)}
                </th>
              ))}
              <th className="p-3 text-yellow-400">Output</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {truthTableData.map((row, idx) => (
              <tr key={idx} className="border-b border-slate-800 hover:bg-slate-700/30 transition-colors">
                {row.map((val, colIdx) => (
                  <td
                    key={colIdx}
                    className={`p-3 ${
                      colIdx === row.length - 1
                        ? 'font-bold text-yellow-500 bg-yellow-500/5'
                        : 'text-slate-300'
                    }`}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {simulationMode && (
        <div className="p-4 bg-green-900/20 border border-green-500/30 rounded-lg">
          <p className="text-xs text-green-400 leading-relaxed">
            <strong>Simulation Mode:</strong> Click on input nodes to toggle their values (0/1) and see the circuit output in real-time.
          </p>
        </div>
      )}

      <div className="mt-auto p-4 bg-slate-800/50 rounded-lg border border-slate-700">
        <p className="text-xs text-slate-400 leading-relaxed italic">
          The {selectedGate} gate evaluates based on its boolean logic.
          {nodes.length > 1 && ' This circuit contains multiple gates - select different gates to see their truth tables.'}
        </p>
      </div>
    </aside>
  );
}
