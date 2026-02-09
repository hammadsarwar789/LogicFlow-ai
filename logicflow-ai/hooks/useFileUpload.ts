import { useRef, useCallback, useState } from 'react';
import { preprocessImage, validateImage } from '@/utils/imageProcessing';

interface UseFileUploadReturn {
  fileInputRef: React.RefObject<HTMLInputElement>;
  loading: boolean;
  error: string | null;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  triggerFileInput: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export function useFileUpload(
  onImageAnalyzed: (base64: string) => Promise<void>
): UseFileUploadReturn {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    
    if (!file) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Validate image
      const validation = validateImage(file);
      if (!validation.valid) {
        throw new Error(validation.error || 'Invalid image file');
      }

      // Preprocess and compress image
      const base64 = await preprocessImage(file);
      
      if (!base64) {
        throw new Error('Failed to process image');
      }

      await onImageAnalyzed(base64);
      
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to process image';
      setError(errorMessage);
      console.error('File upload error:', err);
      throw err; // Re-throw to allow parent component to handle
    } finally {
      setLoading(false);
      
      // Reset file input to allow re-uploading the same file
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [onImageAnalyzed]);

  const triggerFileInput = useCallback(() => {
    clearError();
    fileInputRef.current?.click();
  }, [clearError]);

  return {
    fileInputRef,
    loading,
    error,
    handleFileUpload,
    triggerFileInput,
    setLoading,
    setError,
    clearError,
  };
}