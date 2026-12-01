// Drag-and-drop image upload with preview, validation, and replace.
import { useCallback, useRef, useState, type DragEvent } from 'react';
import { UploadIcon, XIcon, ImageIcon } from './Icons';
import { isValidImageFile, formatFileSize } from '@/utils/validation';

interface ImageUploadProps {
  file: File | null;
  previewUrl: string | null;
  onFileSelected: (file: File | null) => void;
}

export function ImageUpload({ file, previewUrl, onFileSelected }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    (selectedFile: File | null) => {
      if (!selectedFile) {
        onFileSelected(null);
        setError(null);
        return;
      }
      const result = isValidImageFile(selectedFile);
      if (!result.ok) {
        setError(result.error ?? 'Invalid file.');
        return;
      }
      setError(null);
      onFileSelected(selectedFile);
    },
    [onFileSelected]
  );

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    handleFile(selected);
  }

  function removeImage() {
    onFileSelected(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  if (file && previewUrl) {
    return (
      <div className="space-y-3">
        <div className="relative inline-block">
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-72 rounded-xl border border-gray-200 object-contain"
          />
          <button
            onClick={removeImage}
            className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:bg-red-700"
            aria-label="Remove image"
          >
            <XIcon size={16} />
          </button>
        </div>
        <div className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-4 py-3">
          <div className="flex items-center gap-2 text-gray-600 min-w-0">
            <ImageIcon size={16} className="shrink-0" />
            <span className="truncate">{file.name}</span>
            <span className="text-gray-400 shrink-0">({formatFileSize(file.size)})</span>
          </div>
          <button
            onClick={() => inputRef.current?.click()}
            className="text-navy-600 font-medium hover:text-navy-700 shrink-0 ml-3"
          >
            Replace
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={onChange}
        />
      </div>
    );
  }

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
          dragOver
            ? 'border-navy-500 bg-navy-50'
            : 'border-gray-300 hover:border-navy-400 hover:bg-gray-50'
        }`}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-navy-50 text-navy-600 flex items-center justify-center">
            <UploadIcon size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-navy-700">
              Drag and drop your image here
            </p>
            <p className="text-sm text-gray-500 mt-1">
              or click to browse files
            </p>
          </div>
          <p className="text-xs text-gray-400">
            JPG, JPEG, PNG, WEBP &mdash; up to 10 MB
          </p>
        </div>
      </div>
      {error && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={onChange}
      />
    </div>
  );
}
