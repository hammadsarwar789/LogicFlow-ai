"use client";
import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import Webcam from "react-webcam";
import { ReactFlow, Background, Controls, NodeTypes, useNodesState, useEdgesState, Connection, addEdge, Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { GateNode, GateType } from '@/components/GateNode';
import { solveGate, generateTruthTable, calculateCircuitOutput } from '@/utils/gateLogic';
import { preprocessImage, validateImage } from '@/utils/imageProcessing';
import { saveCircuit, getSavedCircuits, loadCircuit, deleteCircuit, exportCircuit, importCircuit, SavedCircuit } from '@/utils/storage';
import { 
  Upload, Camera, Zap, Loader2, Table as TableIcon, 
  Save, Download, FolderOpen, Trash2, X, AlertCircle,
  Play, Square, FileText
} from 'lucide-react';

const nodeTypes: NodeTypes = {
  gateNode: GateNode,
};

export default function Home() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [circuitName, setCircuitName] = useState('');
  const [savedCircuits, setSavedCircuits] = useState<SavedCircuit[]>([]);
  const [simulationMode, setSimulationMode] = useState(false);
  const [selectedGate, setSelectedGate] = useState<string | null>(null);
  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved circuits on mount
  useEffect(() => {
    setSavedCircuits(getSavedCircuits());
  }, []);

  // Track input node values in state
  const [inputValues, setInputValues] = useState<Map<string, number>>(new Map());
  
  // Function to calculate and update circuit outputs (called on-demand only)
  const calculateAndUpdateOutputs = useCallback(() => {
    if (!simulationMode || nodes.length === 0) return;
    
    // Create nodes snapshot with current input values
    const nodesSnapshot = nodes.map((node: any) => {
      const gateType = (node.data?.gateType || node.data?.label || '').toUpperCase();
      const isInputNode = gateType.includes('INPUT') || 
                         edges.filter((e: any) => e.target === node.id).length === 0;
      
      // For input nodes, use the value from state, otherwise use current node value
      const value = isInputNode 
        ? (inputValues.get(node.id) ?? node.data?.value ?? 0)
        : (inputValues.get(node.id) ?? node.data?.value ?? 0);
      
      return {
        id: node.id,
        type: node.type,
        position: node.position,
        data: {
          gateType: node.data?.gateType,
          label: node.data?.label,
          inputCount: node.data?.inputCount,
          value,
        },
      };
    });
    
    // Calculate outputs
    const outputs = calculateCircuitOutput(nodesSnapshot, edges);
    
    // Update nodes with outputs - only if they actually changed
    setNodes((nds) => {
      let hasChanges = false;
      const updated = nds.map((node) => {
        const newOutput = outputs.get(node.id);
        const currentOutput = (node.data as any)?.output;
        const newInputs = edges
          .filter((e) => e.target === node.id)
          .map((e) => outputs.get(e.source) ?? 0);
        const currentInputs = (node.data as any)?.inputs || [];

        if (newOutput !== currentOutput || 
            JSON.stringify(newInputs) !== JSON.stringify(currentInputs)) {
          hasChanges = true;
          return {
            ...node,
            data: {
              ...(node.data as any),
              output: newOutput,
              inputs: newInputs,
            },
          };
        }
        return node;
      });
      
      return hasChanges ? updated : nds;
    });
  }, [simulationMode, nodes, edges, inputValues, setNodes]);

  // Clear outputs when simulation mode is turned off
  useEffect(() => {
    if (!simulationMode) {
      setInputValues(new Map());
      setNodes((nds) =>
        nds.map((node) => ({
          ...node,
          data: {
            ...(node.data as any),
            output: undefined,
            inputs: undefined,
          },
        }))
      );
    }
  }, [simulationMode, setNodes]);
  
  // Use refs to track current nodes/edges without causing re-renders
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, [nodes, edges]);
  
  // Recalculate outputs when input values change (but only in simulation mode)
  const inputValuesStr = useMemo(() => 
    Array.from(inputValues.entries()).map(([id, val]) => `${id}:${val}`).sort().join(','),
    [inputValues]
  );
  
  useEffect(() => {
    if (simulationMode && inputValues.size > 0 && nodesRef.current.length > 0) {
      // Use refs to get current values without adding to dependencies
      const currentNodes = nodesRef.current;
      const currentEdges = edgesRef.current;
      
      // Calculate directly here to avoid dependency on callback
      const nodesSnapshot = currentNodes.map((node: any) => {
        const gateType = (node.data?.gateType || node.data?.label || '').toUpperCase();
        const isInputNode = gateType.includes('INPUT') || 
                           currentEdges.filter((e: any) => e.target === node.id).length === 0;
        const value = isInputNode 
          ? (inputValues.get(node.id) ?? node.data?.value ?? 0)
          : (inputValues.get(node.id) ?? node.data?.value ?? 0);
        return {
          id: node.id,
          type: node.type,
          position: node.position,
          data: {
            gateType: node.data?.gateType,
            label: node.data?.label,
            inputCount: node.data?.inputCount,
            value,
          },
        };
      });
      const outputs = calculateCircuitOutput(nodesSnapshot, currentEdges);
      setNodes((nds) => {
        let hasChanges = false;
        const updated = nds.map((node) => {
          const newOutput = outputs.get(node.id);
          const currentOutput = (node.data as any)?.output;
          const newInputs = currentEdges
            .filter((e) => e.target === node.id)
            .map((e) => outputs.get(e.source) ?? 0);
          const currentInputs = (node.data as any)?.inputs || [];
          if (newOutput !== currentOutput || 
              JSON.stringify(newInputs) !== JSON.stringify(currentInputs)) {
            hasChanges = true;
            return {
              ...node,
              data: {
                ...(node.data as any),
                output: newOutput,
                inputs: newInputs,
              },
            };
          }
          return node;
        });
        return hasChanges ? updated : nds;
      });
    }
  }, [inputValuesStr, simulationMode, setNodes]);
  
  // Reset inputs when circuit structure changes (new circuit loaded)
  const prevNodesLengthRef = useRef<number>(0);
  useEffect(() => {
    if (nodes.length !== prevNodesLengthRef.current && nodes.length > 0) {
      prevNodesLengthRef.current = nodes.length;
      setInputValues(new Map());
    }
  }, [nodes.length]);

  // Find primary gate for truth table
  useEffect(() => {
    if (nodes.length > 0) {
      const outputNode = nodes.find((n: any) => {
        const gateType = (n.data?.gateType || n.data?.label || '').toUpperCase();
        return !gateType.includes('INPUT') && edges.filter((e) => e.target === n.id).length > 0;
      }) || nodes[0];
      setSelectedGate(outputNode?.data?.gateType || outputNode?.data?.label || null);
    }
  }, [nodes, edges]);

  const analyzeImage = async (base64: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64 }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Failed to analyze image');
      }

      if (data.nodes && Array.isArray(data.nodes)) {
        // Ensure all nodes use the gateNode type
        let processedNodes = data.nodes.map((node: any) => ({
          ...node,
          type: 'gateNode',
          data: {
            ...node.data,
            gateType: node.data?.gateType || node.data?.label?.toUpperCase() || 'AND',
            inputCount: node.data?.inputCount !== undefined 
              ? node.data?.inputCount 
              : (node.data?.gateType === 'INPUT' ? 0 :
                 node.data?.gateType === 'OUTPUT' ? 1 :
                 node.data?.gateType === 'NOT' || node.data?.gateType === 'BUFFER' ? 1 : 2),
          },
        }));

        const processedEdges = data.edges || [];
        
        // Identify nodes with no incoming edges (these are inputs)
        const nodesWithIncomingEdges = new Set(processedEdges.map((e: any) => e.target));
        const nodesWithOutgoingEdges = new Set(processedEdges.map((e: any) => e.source));
        
        // Find nodes that should be INPUT nodes (no incoming edges and not already marked as INPUT)
        const existingNodeIds = new Set(processedNodes.map((n: any) => n.id));
        const inputNodesToCreate: any[] = [];
        const outputNodesToCreate: any[] = [];
        
        // Check each node - if it has no incoming edges and isn't INPUT, we need to create an INPUT node
        processedNodes.forEach((node: any) => {
          const gateType = (node.data?.gateType || '').toUpperCase();
          const hasIncoming = nodesWithIncomingEdges.has(node.id);
          const hasOutgoing = nodesWithOutgoingEdges.has(node.id);
          
          // If node has no incoming edges and isn't already INPUT, create an INPUT node
          if (!hasIncoming && gateType !== 'INPUT') {
            // Check if INPUT node already exists for this connection
            const edgeFromInput = processedEdges.find((e: any) => e.target === node.id);
            if (!edgeFromInput || !existingNodeIds.has(edgeFromInput.source)) {
              const inputId = `input_${node.id}`;
              if (!existingNodeIds.has(inputId)) {
                inputNodesToCreate.push({
                  id: inputId,
                  type: 'gateNode',
                  data: {
                    label: `IN${inputNodesToCreate.length + 1}`,
                    gateType: 'INPUT',
                    inputCount: 0,
                  },
                  position: {
                    x: (node.position?.x || 100) - 150,
                    y: node.position?.y || 100,
                  },
                });
                // Create edge from new INPUT to this node
                processedEdges.push({
                  id: `e_${inputId}_${node.id}`,
                  source: inputId,
                  target: node.id,
                  sourceHandle: 'output',
                  targetHandle: 'input-0',
                });
              }
            }
          }
          
          // If node has no outgoing edges and isn't already OUTPUT, create an OUTPUT node
          if (!hasOutgoing && gateType !== 'OUTPUT') {
            const outputId = `output_${node.id}`;
            if (!existingNodeIds.has(outputId)) {
              outputNodesToCreate.push({
                id: outputId,
                type: 'gateNode',
                data: {
                  label: `OUT${outputNodesToCreate.length + 1}`,
                  gateType: 'OUTPUT',
                  inputCount: 1,
                },
                position: {
                  x: (node.position?.x || 100) + 150,
                  y: node.position?.y || 100,
                },
              });
              // Create edge from this node to new OUTPUT
              processedEdges.push({
                id: `e_${node.id}_${outputId}`,
                source: node.id,
                target: outputId,
                sourceHandle: 'output',
                targetHandle: 'input-0',
              });
            }
          }
        });

        // Add created INPUT and OUTPUT nodes
        processedNodes = [...processedNodes, ...inputNodesToCreate, ...outputNodesToCreate];

        // Ensure INPUT nodes have inputCount = 0
        processedNodes = processedNodes.map((node: any) => {
          const gateType = (node.data?.gateType || '').toUpperCase();
          if (gateType === 'INPUT') {
            return {
              ...node,
              data: {
                ...node.data,
                inputCount: 0,
              },
            };
          }
          return node;
        });

        console.log('Processed nodes:', processedNodes.length, 'Edges:', processedEdges.length);
        console.log('Input nodes:', processedNodes.filter((n: any) => (n.data?.gateType || '').toUpperCase() === 'INPUT'));
        console.log('Output nodes:', processedNodes.filter((n: any) => (n.data?.gateType || '').toUpperCase() === 'OUTPUT'));

        setNodes(processedNodes);
        setEdges(processedEdges);
        setShowCamera(false);
        setSimulationMode(false);
      } else {
        throw new Error('Invalid response format from server');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while analyzing the image');
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const capture = useCallback(async () => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      const base64 = imageSrc.split(',')[1];
      await analyzeImage(base64);
    }
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate image
    const validation = validateImage(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid image file');
      return;
    }

    try {
      // Preprocess and compress image
      const base64 = await preprocessImage(file);
      await analyzeImage(base64);
    } catch (err: any) {
      setError(err.message || 'Failed to process image');
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = () => {
    if (nodes.length === 0) {
      setError('No circuit to save');
      return;
    }
    setShowSaveDialog(true);
  };

  const confirmSave = () => {
    if (!circuitName.trim()) {
      setError('Please enter a circuit name');
      return;
    }
    saveCircuit(nodes, edges, circuitName);
    setSavedCircuits(getSavedCircuits());
    setShowSaveDialog(false);
    setCircuitName('');
  };

  const handleLoad = () => {
    setSavedCircuits(getSavedCircuits());
    setShowLoadDialog(true);
  };

  const loadSavedCircuit = (id: string) => {
    const circuit = loadCircuit(id);
    if (circuit) {
      setNodes(circuit.nodes);
      setEdges(circuit.edges);
      setShowLoadDialog(false);
      setSimulationMode(false);
    }
  };

  const handleDeleteCircuit = (id: string) => {
    if (confirm('Delete this saved circuit?')) {
      deleteCircuit(id);
      setSavedCircuits(getSavedCircuits());
    }
  };

  const handleExport = () => {
    if (nodes.length === 0) {
      setError('No circuit to export');
      return;
    }
    const json = exportCircuit(nodes, edges);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `circuit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const json = event.target?.result as string;
          const circuit = importCircuit(json);
          if (circuit) {
            setNodes(circuit.nodes);
            setEdges(circuit.edges);
            setSimulationMode(false);
          } else {
            setError('Invalid circuit file');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const toggleInput = useCallback((nodeId: string) => {
    console.log('=== TOGGLE INPUT CALLED ===', nodeId);
    
    if (!simulationMode) {
      setSimulationMode(true);
    }
    
    // Get current value
    const currentNodes = nodesRef.current;
    const node = currentNodes.find((n: any) => n.id === nodeId);
    const currentValue = inputValues.get(nodeId) ?? (node?.data as any)?.value ?? 0;
    const newValue = currentValue === 1 ? 0 : 1;
    
    console.log('Toggling:', { nodeId, currentValue, newValue });
    
    // Update input values
    const updatedInputValues = new Map(inputValues);
    updatedInputValues.set(nodeId, newValue);
    setInputValues(updatedInputValues);
    
    // Immediately calculate and update outputs
    const currentEdges = edgesRef.current;
    
    const nodesSnapshot = currentNodes.map((node: any) => {
      const gateType = (node.data?.gateType || node.data?.label || '').toUpperCase();
      const isInputNode = gateType.includes('INPUT') || 
                         currentEdges.filter((e: any) => e.target === node.id).length === 0;
      // Use updated map for input nodes
      const value = isInputNode 
        ? (updatedInputValues.get(node.id) ?? node.data?.value ?? 0)
        : (updatedInputValues.get(node.id) ?? node.data?.value ?? 0);
      return {
        id: node.id,
        type: node.type,
        position: node.position,
        data: {
          gateType: node.data?.gateType,
          label: node.data?.label,
          inputCount: node.data?.inputCount,
          value,
        },
      };
    });
    
    console.log('Calculating with', nodesSnapshot.length, 'nodes');
    const outputs = calculateCircuitOutput(nodesSnapshot, currentEdges);
    console.log('Outputs calculated:', Array.from(outputs.entries()));
    
    // Update nodes with outputs
    setNodes((nds) => {
      const updatedNodes = nds.map((node) => {
        const newOutput = outputs.get(node.id);
        const currentOutput = (node.data as any)?.output;
        const newInputs = currentEdges
          .filter((e) => e.target === node.id)
          .map((e) => outputs.get(e.source) ?? 0);
        const currentInputs = (node.data as any)?.inputs || [];
        
        if (newOutput !== currentOutput || 
            JSON.stringify(newInputs) !== JSON.stringify(currentInputs)) {
          return {
            ...node,
            data: {
              ...(node.data as any),
              output: newOutput,
              inputs: newInputs,
              // Also update value for input nodes
              value: updatedInputValues.get(node.id) ?? node.data?.value,
            },
          };
        }
        return node;
      });
      console.log('Nodes updated');
      return updatedNodes;
    });
  }, [simulationMode, inputValues]);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) => addEdge(params, eds));
    },
    [setEdges]
  );

  // Generate truth table for selected gate
  const truthTableData = useMemo(() => {
    if (!selectedGate) return [];
    const gateType = (selectedGate as string).toUpperCase();
    const inputCount = nodes.find((n: any) => 
      (n.data?.gateType || n.data?.label || '').toUpperCase() === gateType
    )?.data?.inputCount || 2;
    return generateTruthTable(gateType, inputCount);
  }, [selectedGate, nodes]);

  return (
    <main className="h-screen w-full flex flex-col bg-[#0f172a] text-white overflow-hidden">
      <nav className="p-4 border-b border-slate-800 flex justify-between items-center bg-[#1e293b] shadow-lg z-10">
        <div className="flex items-center gap-2">
          <Zap className="text-yellow-400 fill-yellow-400 animate-pulse" />
          <h1 className="text-xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
            LogicFlow AI
          </h1>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => {
              const newMode = !simulationMode;
              setSimulationMode(newMode);
              if (newMode && nodes.length > 0) {
                // Calculate initial outputs when simulation is turned on
                setTimeout(() => {
                  const nodesSnapshot = nodes.map((node: any) => {
                    const gateType = (node.data?.gateType || node.data?.label || '').toUpperCase();
                    const isInputNode = gateType.includes('INPUT') || 
                                       edges.filter((e: any) => e.target === node.id).length === 0;
                    const value = isInputNode 
                      ? (inputValues.get(node.id) ?? node.data?.value ?? 0)
                      : (inputValues.get(node.id) ?? node.data?.value ?? 0);
                    return {
                      id: node.id,
                      type: node.type,
                      position: node.position,
                      data: {
                        gateType: node.data?.gateType,
                        label: node.data?.label,
                        inputCount: node.data?.inputCount,
                        value,
                      },
                    };
                  });
                  const outputs = calculateCircuitOutput(nodesSnapshot, edges);
                  setNodes((nds) => {
                    let hasChanges = false;
                    const updated = nds.map((node) => {
                      const newOutput = outputs.get(node.id);
                      const currentOutput = (node.data as any)?.output;
                      const newInputs = edges
                        .filter((e) => e.target === node.id)
                        .map((e) => outputs.get(e.source) ?? 0);
                      const currentInputs = (node.data as any)?.inputs || [];
                      if (newOutput !== currentOutput || 
                          JSON.stringify(newInputs) !== JSON.stringify(currentInputs)) {
                        hasChanges = true;
                        return {
                          ...node,
                          data: {
                            ...(node.data as any),
                            output: newOutput,
                            inputs: newInputs,
                          },
                        };
                      }
                      return node;
                    });
                    return hasChanges ? updated : nds;
                  });
                }, 0);
              }
            }}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium ${
              simulationMode
                ? 'bg-green-600 hover:bg-green-700 shadow-lg shadow-green-900/20'
                : 'bg-slate-700 hover:bg-slate-600'
            }`}
          >
            {simulationMode ? <Square size={18} /> : <Play size={18} />}
            {simulationMode ? 'Stop Sim' : 'Simulate'}
          </button>

          <button onClick={handleSave} className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium shadow-lg shadow-purple-900/20">
            <Save size={18} />
            Save
          </button>

          <button onClick={handleLoad} className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium shadow-lg shadow-indigo-900/20">
            <FolderOpen size={18} />
            Load
          </button>

          <button onClick={handleExport} className="bg-cyan-600 hover:bg-cyan-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium shadow-lg shadow-cyan-900/20">
            <Download size={18} />
            Export
          </button>

          <button onClick={handleImport} className="bg-teal-600 hover:bg-teal-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium shadow-lg shadow-teal-900/20">
            <FileText size={18} />
            Import
          </button>
          
          <button onClick={() => setShowCamera(!showCamera)} className="bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium shadow-lg shadow-emerald-900/20">
            <Camera size={18} />
            {showCamera ? "Close" : "Scan"}
          </button>
          
          <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium shadow-lg shadow-blue-900/20">
            <Upload size={18} />
            Upload
            <input 
              ref={fileInputRef}
              type="file" 
              hidden 
              onChange={handleFileUpload} 
              accept="image/*" 
            />
          </label>
        </div>
      </nav>
      
      <div className="flex-1 relative flex">
        {/* React Flow Canvas */}
        <div className="flex-1 relative">
          {loading && (
            <div className="absolute inset-0 bg-slate-900/70 z-[100] flex flex-col items-center justify-center backdrop-blur-md">
              <Loader2 className="w-12 h-12 text-yellow-400 animate-spin mb-4" />
              <p className="text-yellow-400 font-mono text-lg animate-pulse uppercase tracking-widest">Digitizing Logic...</p>
            </div>
          )}

          {error && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-600/90 text-white px-6 py-3 rounded-lg flex items-center gap-3 shadow-xl max-w-md">
              <AlertCircle size={20} />
              <span className="flex-1">{error}</span>
              <button onClick={() => setError(null)} className="hover:bg-red-700 rounded p-1">
                <X size={16} />
              </button>
            </div>
          )}

          {showCamera && (
            <div className="absolute top-10 left-1/2 -translate-x-1/2 z-50 bg-slate-800 p-3 rounded-2xl border-4 border-emerald-500 shadow-[0_0_50px_rgba(16,185,129,0.3)]">
              <Webcam 
                audio={false} 
                ref={webcamRef} 
                screenshotFormat="image/jpeg" 
                className="rounded-lg w-[480px] h-[360px] object-cover" 
              />
              <button 
                onClick={capture} 
                disabled={loading} 
                className="w-full mt-4 bg-emerald-500 py-4 rounded-xl font-bold hover:bg-emerald-400 text-slate-900 text-lg uppercase transition-colors disabled:opacity-50"
              >
                Capture & Analyze
              </button>
            </div>
          )}

          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(event, node) => {
              // Allow toggling inputs even if simulation mode is off (will enable it)
              const nodeData = (node.data as any);
              const gateType = (nodeData?.gateType || nodeData?.label || '').toUpperCase();
              const currentEdges = edgesRef.current;
              const incomingEdges = currentEdges.filter((e: any) => e.target === node.id);
              // A node is an input if it has no incoming edges OR is explicitly marked as INPUT
              const isInputNode = gateType.includes('INPUT') || incomingEdges.length === 0;
              
              console.log('🔵 Node clicked:', {
                id: node.id,
                gateType: gateType,
                label: nodeData?.label,
                incomingEdgesCount: incomingEdges.length,
                isInputNode: isInputNode,
                simulationMode: simulationMode
              });
              
              if (isInputNode) {
                event.stopPropagation();
                console.log('✅ Toggling input node:', node.id);
                toggleInput(node.id);
              } else {
                console.log('❌ Not an input node. Gate:', gateType, 'Incoming edges:', incomingEdges.length);
              }
            }}
            nodeTypes={nodeTypes}
            colorMode="dark"
            fitView
            connectionLineStyle={{ stroke: '#60a5fa', strokeWidth: 2 }}
            defaultEdgeOptions={{ animated: simulationMode, style: { strokeWidth: 2 } }}
          >
            <Background color="#334155" gap={25} size={2} />
            <Controls />
          </ReactFlow>
        </div>

        {/* Truth Table & Circuit Info Sidebar */}
        {selectedGate && truthTableData.length > 0 && (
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
        )}
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <div className="absolute inset-0 bg-black/50 z-[200] flex items-center justify-center">
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 w-96">
            <h3 className="text-xl font-bold mb-4">Save Circuit</h3>
            <input
              type="text"
              value={circuitName}
              onChange={(e) => setCircuitName(e.target.value)}
              placeholder="Enter circuit name..."
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg mb-4 focus:outline-none focus:border-blue-500"
              onKeyDown={(e) => e.key === 'Enter' && confirmSave()}
              autoFocus
            />
            <div className="flex gap-3">
              <button
                onClick={confirmSave}
                className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setShowSaveDialog(false);
                  setCircuitName('');
                }}
                className="flex-1 bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Load Dialog */}
      {showLoadDialog && (
        <div className="absolute inset-0 bg-black/50 z-[200] flex items-center justify-center">
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 w-96 max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">Load Circuit</h3>
            {savedCircuits.length === 0 ? (
              <p className="text-slate-400 text-center py-8">No saved circuits</p>
            ) : (
              <div className="space-y-2">
                {savedCircuits.map((circuit) => (
                  <div
                    key={circuit.id}
                    className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{circuit.name}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(circuit.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => loadSavedCircuit(circuit.id)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDeleteCircuit(circuit.id)}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 rounded text-sm"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowLoadDialog(false)}
              className="w-full mt-4 bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
