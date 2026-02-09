import { useState, useCallback, useRef, useEffect } from 'react';
import { calculateCircuitOutput } from '@/utils/gateLogic';

interface CircuitNode {
  id: string;
  type?: string;
  position: { x: number; y: number };
  data: {
    gateType?: string;
    label?: string;
    inputCount?: number;
    value?: number;
    inputs?: number[];
    output?: number;
  };
}

interface CircuitEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

interface UseCircuitSimulationReturn {
  simulationMode: boolean;
  inputValues: Map<string, number>;
  setSimulationMode: (mode: boolean) => void;
  toggleSimulation: () => void;
  toggleInput: (nodeId: string, nodes: CircuitNode[], edges: CircuitEdge[]) => CircuitNode[];
  clearSimulation: () => void;
  resetSimulation: () => void;
  updateRefs: (nodes: CircuitNode[], edges: CircuitEdge[]) => void;
  calculateOutputs: (
    nodes: CircuitNode[], 
    edges: CircuitEdge[], 
    inputValuesMap?: Map<string, number>
  ) => CircuitNode[];
}

export function useCircuitSimulation(): UseCircuitSimulationReturn {
  const [simulationMode, setSimulationMode] = useState(false);
  const [inputValues, setInputValues] = useState<Map<string, number>>(new Map());

  const nodesRef = useRef<CircuitNode[]>([]);
  const edgesRef = useRef<CircuitEdge[]>([]);

  useEffect(() => {
    // Initialize refs on mount
    nodesRef.current = [];
    edgesRef.current = [];
  }, []);

  const updateRefs = useCallback((nodes: CircuitNode[], edges: CircuitEdge[]) => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, []);

  const toggleSimulation = useCallback(() => {
    setSimulationMode(prev => !prev);
  }, []);

  const calculateOutputs = useCallback((
    nodes: CircuitNode[], 
    edges: CircuitEdge[], 
    inputValuesMap?: Map<string, number>
  ): CircuitNode[] => {
    const valuesToUse = inputValuesMap || inputValues;
    
    const nodesSnapshot = nodes.map((node) => {
      const gateType = (node.data?.gateType || node.data?.label || '').toUpperCase();
      
      // Check if this is an input node (no incoming edges)
      const isInputNode = gateType.includes('INPUT') ||
                         edges.filter((e) => e.target === node.id).length === 0;
      
      // Get value from inputValues map or node data
      const value = isInputNode
        ? (valuesToUse.get(node.id) ?? node.data?.value ?? 0)
        : (valuesToUse.get(node.id) ?? node.data?.value ?? 0);
      
      return {
        id: node.id,
        type: node.type,
        position: node.position,
        data: {
          ...node.data,
          gateType: node.data?.gateType,
          label: node.data?.label,
          inputCount: node.data?.inputCount,
          value,
        },
      };
    });

    return calculateCircuitOutput(nodesSnapshot, edges);
  }, [inputValues]);

  const toggleInput = useCallback((
    nodeId: string, 
    nodes: CircuitNode[], 
    edges: CircuitEdge[]
  ): CircuitNode[] => {
    // Enable simulation mode if not already enabled
    if (!simulationMode) {
      setSimulationMode(true);
    }

    // Find the node and get current value
    const node = nodes.find((n) => n.id === nodeId);
    const currentValue = inputValues.get(nodeId) ?? node?.data?.value ?? 0;
    
    // Toggle between 0 and 1
    const newValue = currentValue === 1 ? 0 : 1;

    // Update the input values map
    const updatedInputValues = new Map(inputValues);
    updatedInputValues.set(nodeId, newValue);
    setInputValues(updatedInputValues);

    // Calculate new outputs with updated input values
    return calculateOutputs(nodes, edges, updatedInputValues);
  }, [simulationMode, inputValues, calculateOutputs]);

  const clearSimulation = useCallback(() => {
    setSimulationMode(false);
    setInputValues(new Map());
  }, []);

  const resetSimulation = useCallback(() => {
    // Keep simulation mode on but reset all values to 0
    const resetValues = new Map<string, number>();
    inputValues.forEach((_, key) => {
      resetValues.set(key, 0);
    });
    setInputValues(resetValues);
  }, [inputValues]);

  return {
    simulationMode,
    inputValues,
    setSimulationMode,
    toggleSimulation,
    toggleInput,
    clearSimulation,
    resetSimulation,
    updateRefs,
    calculateOutputs,
  };
}