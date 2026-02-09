// Save/Load functionality for circuits with localStorage

export interface SavedCircuit {
  id: string;
  name: string;
  nodes: any[];
  edges: any[];
  timestamp: number;
  description?: string;
  tags?: string[];
}

const STORAGE_KEY = 'logicflow_saved_circuits';
const SETTINGS_KEY = 'logicflow_settings';

/**
 * Get all saved circuits from localStorage
 */
export function getSavedCircuits(): SavedCircuit[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load saved circuits:', error);
    return [];
  }
}

/**
 * Save a circuit to localStorage
 */
export function saveCircuit(
  nodes: any[], 
  edges: any[], 
  name?: string,
  description?: string
): string {
  try {
    const circuits = getSavedCircuits();
    const id = `circuit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const circuit: SavedCircuit = {
      id,
      name: name || `Circuit ${circuits.length + 1}`,
      nodes,
      edges,
      timestamp: Date.now(),
      description,
      tags: []
    };

    circuits.push(circuit);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(circuits));
    
    return id;
  } catch (error) {
    console.error('Failed to save circuit:', error);
    throw new Error('Failed to save circuit');
  }
}

/**
 * Update an existing circuit
 */
export function updateCircuit(
  id: string,
  updates: Partial<Omit<SavedCircuit, 'id'>>
): boolean {
  try {
    const circuits = getSavedCircuits();
    const index = circuits.findIndex(c => c.id === id);
    
    if (index === -1) return false;
    
    circuits[index] = {
      ...circuits[index],
      ...updates,
      timestamp: Date.now() // Update timestamp
    };
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(circuits));
    return true;
  } catch (error) {
    console.error('Failed to update circuit:', error);
    return false;
  }
}

/**
 * Load a specific circuit by ID
 */
export function loadCircuit(id: string): SavedCircuit | null {
  const circuits = getSavedCircuits();
  return circuits.find(c => c.id === id) || null;
}

/**
 * Delete a circuit by ID
 */
export function deleteCircuit(id: string): boolean {
  try {
    const circuits = getSavedCircuits();
    const filtered = circuits.filter(c => c.id !== id);
    
    if (filtered.length === circuits.length) return false;
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch (error) {
    console.error('Failed to delete circuit:', error);
    return false;
  }
}

/**
 * Delete all saved circuits
 */
export function clearAllCircuits(): boolean {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear circuits:', error);
    return false;
  }
}

/**
 * Export circuit to JSON string
 */
export function exportCircuit(nodes: any[], edges: any[], name?: string): string {
  const data = {
    version: '1.0',
    name: name || 'Exported Circuit',
    timestamp: Date.now(),
    nodes,
    edges
  };
  return JSON.stringify(data, null, 2);
}

/**
 * Import circuit from JSON string
 */
export function importCircuit(json: string): { nodes: any[]; edges: any[]; name?: string } | null {
  try {
    const data = JSON.parse(json);
    
    // Validate required fields
    if (!data.nodes || !Array.isArray(data.nodes)) {
      throw new Error('Invalid circuit data: missing nodes');
    }
    
    if (!data.edges || !Array.isArray(data.edges)) {
      throw new Error('Invalid circuit data: missing edges');
    }
    
    return {
      nodes: data.nodes,
      edges: data.edges,
      name: data.name
    };
  } catch (error) {
    console.error('Failed to import circuit:', error);
    return null;
  }
}

/**
 * Export circuit as downloadable file
 */
export function downloadCircuit(nodes: any[], edges: any[], filename?: string): void {
  try {
    const json = exportCircuit(nodes, edges, filename);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `${filename || 'circuit'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to download circuit:', error);
    throw new Error('Failed to download circuit');
  }
}

/**
 * Search circuits by name or tags
 */
export function searchCircuits(query: string): SavedCircuit[] {
  const circuits = getSavedCircuits();
  const lowerQuery = query.toLowerCase();
  
  return circuits.filter(circuit => {
    const nameMatch = circuit.name.toLowerCase().includes(lowerQuery);
    const descMatch = circuit.description?.toLowerCase().includes(lowerQuery);
    const tagsMatch = circuit.tags?.some(tag => tag.toLowerCase().includes(lowerQuery));
    
    return nameMatch || descMatch || tagsMatch;
  });
}

/**
 * Get circuits sorted by timestamp (newest first)
 */
export function getRecentCircuits(limit?: number): SavedCircuit[] {
  const circuits = getSavedCircuits();
  const sorted = circuits.sort((a, b) => b.timestamp - a.timestamp);
  
  return limit ? sorted.slice(0, limit) : sorted;
}

// Settings Management

export interface AppSettings {
  theme?: 'dark' | 'light';
  autoSave?: boolean;
  showGrid?: boolean;
  snapToGrid?: boolean;
  gridSize?: number;
  defaultGateInputs?: number;
}

/**
 * Get app settings
 */
export function getSettings(): AppSettings {
  if (typeof window === 'undefined') return {};
  
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to load settings:', error);
    return {};
  }
}

/**
 * Save app settings
 */
export function saveSettings(settings: AppSettings): boolean {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.error('Failed to save settings:', error);
    return false;
  }
}

/**
 * Update specific setting
 */
export function updateSetting<K extends keyof AppSettings>(
  key: K,
  value: AppSettings[K]
): boolean {
  try {
    const settings = getSettings();
    settings[key] = value;
    return saveSettings(settings);
  } catch (error) {
    console.error('Failed to update setting:', error);
    return false;
  }
}

/**
 * Clear all settings
 */
export function clearSettings(): boolean {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear settings:', error);
    return false;
  }
}

/**
 * Get storage usage info
 */
export function getStorageInfo(): {
  used: number;
  total: number;
  percentage: number;
} {
  if (typeof window === 'undefined') {
    return { used: 0, total: 0, percentage: 0 };
  }

  try {
    // Get all localStorage data
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += localStorage[key].length + key.length;
      }
    }

    // Most browsers have ~5-10MB localStorage limit
    const limit = 5 * 1024 * 1024; // 5MB estimate
    
    return {
      used: total,
      total: limit,
      percentage: Math.round((total / limit) * 100)
    };
  } catch (error) {
    console.error('Failed to get storage info:', error);
    return { used: 0, total: 0, percentage: 0 };
  }
}

/**
 * Check if localStorage is available
 */
export function isLocalStorageAvailable(): boolean {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}