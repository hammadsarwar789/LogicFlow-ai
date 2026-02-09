import React from 'react';
import { Upload, Loader2 } from 'lucide-react';

interface FileUploadProps {
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  fileInputRef: React.RefObject<HTMLInputElement>;
  loading?: boolean;
  disabled?: boolean;
}

export function FileUpload({ 
  onFileUpload, 
  fileInputRef, 
  loading = false,
  disabled = false 
}: FileUploadProps) {
  const isDisabled = disabled || loading;

  return (
    <label 
      className={`
        cursor-pointer bg-blue-600 hover:bg-blue-700 
        px-4 py-2 rounded-lg flex items-center gap-2 
        transition-all font-medium 
        shadow-lg shadow-blue-900/20
        ${isDisabled ? 'opacity-50 cursor-not-allowed bg-blue-600/50 hover:bg-blue-600/50' : ''}
      `}
    >
      {loading ? (
        <>
          <Loader2 size={18} className="animate-spin" />
          Uploading...
        </>
      ) : (
        <>
          <Upload size={18} />
          Upload
        </>
      )}
      <input
        ref={fileInputRef}
        type="file"
        hidden
        onChange={onFileUpload}
        accept="image/*"
        disabled={isDisabled}
      />
    </label>
  );
}