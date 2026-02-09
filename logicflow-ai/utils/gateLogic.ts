// Enhanced gate logic with support for multiple inputs and all gate types
export type GateType = 'AND' | 'OR' | 'XOR' | 'NOT' | 'NAND' | 'NOR' | 'XNOR' | 'BUFFER' | 'INPUT' | 'OUTPUT';

export interface CircuitNode {
  id: string;
  type?: string;
  position?: { x: number; y: number };
  data: {
    gateType?: string;
    label?: string;
    value?: number;
    inputCount?: number;
    inputs?: number[];
    output?: number;
  };
}

export interface CircuitEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

/**
 * Calculate the output of a single gate based on its inputs
 * Enhanced to handle all gate types including multi-input XOR
 */
export function solveGate(gateType: string, inputs: number[]): number {
  const type = gateType.toUpperCase();
  
  // Handle empty inputs
  if (inputs.length === 0) return 0;
  
  // Handle single input gates
  if (inputs.length === 1) {
    const a = inputs[0];
    if (type.includes('NOT')) return a === 1 ? 0 : 1;
    if (type.includes('BUFFER')) return a;
    if (type.includes('INPUT') || type.includes('OUTPUT')) return a;
  }

  // Handle multi-input gates
  if (type.includes('AND')) {
    return inputs.every(i => i === 1) ? 1 : 0;
  }
  
  if (type.includes('OR')) {
    return inputs.some(i => i === 1) ? 1 : 0;
  }
  
  if (type.includes('XOR')) {
    // Multi-input XOR: output 1 if odd number of 1s
    const ones = inputs.filter(i => i === 1).length;
    return ones % 2 === 1 ? 1 : 0;
  }
  
  if (type.includes('NAND')) {
    return inputs.every(i => i === 1) ? 0 : 1;
  }
  
  if (type.includes('NOR')) {
    return inputs.some(i => i === 1) ? 0 : 1;
  }
  
  if (type.includes('XNOR')) {
    // Multi-input XNOR: output 1 if even number of 1s
    const ones = inputs.filter(i => i === 1).length;
    return ones % 2 === 0 ? 1 : 0;
  }

  return 0;
}

// Alias for backward compatibility
export const calculateGateOutput = solveGate;

/**
 * Generate truth table for a gate type
 */
export function generateTruthTable(gateType: string, inputCount: number = 2): number[][] {
  const rows: number[][] = [];
  const combinations = Math.pow(2, inputCount);
  
  for (let i = 0; i < combinations; i++) {
    const inputs: number[] = [];
    for (let j = inputCount - 1; j >= 0; j--) {
      inputs.push((i >> j) & 1);
    }
    const output = solveGate(gateType, inputs);
    rows.push([...inputs, output]);
  }
  
  return rows;
}

/**
 * Calculate outputs for all nodes in the circuit
 * Uses topological sort to process nodes in correct dependency order
 */
export function calculateCircuitOutput(nodes: CircuitNode[], edges: CircuitEdge[]): CircuitNode[] {
  const outputs = new Map<string, number>();
  const nodeMap = new Map(nodes.map(n => [n.id, { ...n }]));
  
  // Identify input nodes
  const inputNodes = nodes.filter(n => {
    const gateType = (n.data?.gateType || n.data?.label || '').toUpperCase();
    return gateType.includes('INPUT') || 
           edges.filter(e => e.target === n.id).length === 0;
  });

  // Set input node values
  inputNodes.forEach(node => {
    const value = node.data?.value ?? 0;
    outputs.set(node.id, value);
  });

  // Topological sort to process nodes in order
  const processed = new Set<string>();
  
  const processNode = (nodeId: string) => {
    if (processed.has(nodeId)) return;
    
    const node = nodeMap.get(nodeId);
    if (!node) return;

    // Get incoming edges for this node
    const incomingEdges = edges.filter(e => e.target === nodeId);
    
    // Process source nodes first (topological sort)
    if (incomingEdges.length > 0) {
      incomingEdges.forEach(edge => {
        if (!processed.has(edge.source)) {
          processNode(edge.source);
        }
      });
    }

    // Collect input values from source nodes
    const inputValues = incomingEdges.map(edge => outputs.get(edge.source) ?? 0);
    
    // Calculate gate output
    const gateType = node.data?.gateType || node.data?.label || 'AND';
    const output = solveGate(gateType, inputValues.length > 0 ? inputValues : [node.data?.value ?? 0]);
    
    // Update outputs map and node
    outputs.set(nodeId, output);
    
    // Update node with calculated values
    const updatedNode = nodeMap.get(nodeId);
    if (updatedNode) {
      updatedNode.data = {
        ...updatedNode.data,
        value: output,
        output,
        inputs: inputValues
      };
    }
    
    processed.add(nodeId);
  };

  // Process all nodes
  nodes.forEach(node => processNode(node.id));

  return Array.from(nodeMap.values());
}

/**
 * Validate circuit for cycles (feedback loops)
 */
export function hasCircuitCycle(nodes: CircuitNode[], edges: CircuitEdge[]): boolean {
  const adjacency = new Map<string, string[]>();
  
  // Build adjacency list
  edges.forEach(edge => {
    const neighbors = adjacency.get(edge.source) || [];
    adjacency.set(edge.source, [...neighbors, edge.target]);
  });

  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  function hasCycle(nodeId: string): boolean {
    visited.add(nodeId);
    recursionStack.add(nodeId);

    const neighbors = adjacency.get(nodeId) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        if (hasCycle(neighbor)) return true;
      } else if (recursionStack.has(neighbor)) {
        return true;
      }
    }

    recursionStack.delete(nodeId);
    return false;
  }

  for (const node of nodes) {
    if (!visited.has(node.id)) {
      if (hasCycle(node.id)) return true;
    }
  }

  return false;
}

/**
 * Get all input nodes in the circuit
 */
export function getInputNodes(nodes: CircuitNode[], edges: CircuitEdge[]): CircuitNode[] {
  return nodes.filter(n => {
    const gateType = (n.data?.gateType || n.data?.label || '').toUpperCase();
    return gateType.includes('INPUT') || 
           edges.filter(e => e.target === n.id).length === 0;
  });
}

/**
 * Get all output nodes in the circuit
 */
export function getOutputNodes(nodes: CircuitNode[], edges: CircuitEdge[]): CircuitNode[] {
  return nodes.filter(n => {
    const gateType = (n.data?.gateType || n.data?.label || '').toUpperCase();
    return gateType.includes('OUTPUT') || 
           edges.filter(e => e.source === n.id).length === 0;
  });
}

/**
 * Validate circuit structure
 */
export function validateCircuit(nodes: CircuitNode[], edges: CircuitEdge[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Check for cycles
  if (hasCircuitCycle(nodes, edges)) {
    errors.push('Circuit contains feedback loops (cycles)');
  }

  // Check for disconnected gates (except input/output nodes)
  nodes.forEach(node => {
    const gateType = (node.data?.gateType || node.data?.label || '').toUpperCase();
    if (!gateType.includes('INPUT') && !gateType.includes('OUTPUT')) {
      const hasInput = edges.some(e => e.target === node.id);
      const hasOutput = edges.some(e => e.source === node.id);
      
      if (!hasInput) {
        errors.push(`Gate ${node.id} has no input connections`);
      }
      if (!hasOutput) {
        errors.push(`Gate ${node.id} has no output connections`);
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors
  };
}