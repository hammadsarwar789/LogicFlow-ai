import { useRef, useCallback, useState } from 'react';

interface UseCameraCaptureReturn {
  webcamRef: React.RefObject<any>;
  isOpen: boolean;
  loading: boolean;
  error: string | null;
  openCamera: () => void;
  closeCamera: () => void;
  toggleCamera: () => void;
  capture: () => Promise<void>;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export function useCameraCapture(
  onImageAnalyzed: (base64: string) => Promise<void>
): UseCameraCaptureReturn {
  const webcamRef = useRef<any>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCamera = useCallback(() => {
    setIsOpen(true);
    setError(null);
  }, []);

  const closeCamera = useCallback(() => {
    setIsOpen(false);
    setError(null);
  }, []);

  const toggleCamera = useCallback(() => {
    setIsOpen(prev => !prev);
    setError(null);
  }, []);

  const capture = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const imageSrc = webcamRef.current?.getScreenshot();
      if (!imageSrc) {
        throw new Error('Failed to capture image from camera');
      }

      // Extract base64 data from data URL
      const base64 = imageSrc.split(',')[1];
      if (!base64) {
        throw new Error('Invalid image data');
      }

      await onImageAnalyzed(base64);
      closeCamera(); // Close camera after successful capture
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to capture and analyze image';
      setError(errorMessage);
      console.error('Camera capture error:', err);
      throw err; // Re-throw to allow parent component to handle
    } finally {
      setLoading(false);
    }
  }, [onImageAnalyzed, closeCamera]);

  return {
    webcamRef,
    isOpen,
    loading,
    error,
    openCamera,
    closeCamera,
    toggleCamera,
    capture,
    setLoading,
    setError,
  };
}