import React from 'react';
import Webcam from 'react-webcam';
import { Camera, X, AlertCircle } from 'lucide-react';

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: () => Promise<void>;
  webcamRef: React.RefObject<Webcam>;
  loading: boolean;
  error: string | null;
}

export function CameraCapture({ 
  isOpen, 
  onClose, 
  onCapture, 
  webcamRef, 
  loading,
  error 
}: CameraCaptureProps) {
  if (!isOpen) return null;

  const handleCapture = async () => {
    try {
      await onCapture();
    } catch (err) {
      // Error is handled in the hook
      console.error('Capture failed:', err);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 animate-in fade-in duration-200"
        onClick={onClose}
      />
      
      {/* Camera Modal */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 animate-in zoom-in-95 duration-200">
        <div className="bg-slate-800 p-4 rounded-2xl border-4 border-emerald-500 shadow-[0_0_50px_rgba(16,185,129,0.3)] w-[90vw] max-w-[600px]">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-emerald-400">
              <Camera size={24} />
              <h3 className="text-lg font-bold">Capture Circuit</h3>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white"
              aria-label="Close camera"
            >
              <X size={24} />
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 rounded-lg flex items-start gap-2">
              <AlertCircle size={20} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Webcam */}
          <div className="relative bg-black rounded-lg overflow-hidden mb-4">
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              videoConstraints={{
                facingMode: 'environment'
              }}
              className="w-full h-auto aspect-video object-cover"
            />
            
            {/* Live Indicator */}
            <div className="absolute top-3 right-3 px-3 py-1 bg-red-500 text-white text-sm font-bold rounded-full flex items-center gap-1.5 animate-pulse">
              <div className="w-2 h-2 bg-white rounded-full" />
              LIVE
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-3">
            <button
              onClick={handleCapture}
              disabled={loading}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/50 disabled:cursor-not-allowed py-4 rounded-xl font-bold text-slate-900 text-lg uppercase transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-3 border-slate-900/30 border-t-slate-900 rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Camera size={20} />
                  Capture & Analyze
                </>
              )}
            </button>
            
            <button
              onClick={onClose}
              disabled={loading}
              className="px-6 py-4 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700/50 disabled:cursor-not-allowed rounded-xl font-bold text-white transition-all"
            >
              Cancel
            </button>
          </div>

          {/* Instructions */}
          <p className="mt-4 text-xs text-slate-400 text-center">
            Position your circuit diagram in the frame and click capture to analyze
          </p>
        </div>
      </div>
    </>
  );
}