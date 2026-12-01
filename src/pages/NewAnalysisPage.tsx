// New Packaging Analysis page: upload, select type, analyze.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { ImageUpload } from '@/components/ImageUpload';
import { Button } from '@/components/Button';
import { useToast } from '@/components/Toast';
import { uploadAndAnalyze } from '@/services/api';
import { PACKAGING_TYPES, type PackagingType } from '@/types';
import { isValidImageFile } from '@/utils/validation';
import {
  CapIcon,
  BoxIcon,
  TabIcon,
  HandIcon,
  ShieldIcon,
  CheckIcon,
  UploadIcon,
  Spinner,
} from '@/components/Icons';

const packagingIcons: Record<PackagingType, typeof CapIcon> = {
  'Medicine Bottle': CapIcon,
  'Blister Pack': TabIcon,
  'Medicine Strip': TabIcon,
  'Medicine Box': BoxIcon,
  Other: BoxIcon,
};

const loadingStages = [
  'Validating image...',
  'Saving image securely...',
  'Sending to AI for analysis...',
  'Analyzing accessibility features...',
  'Calculating accessibility score...',
  'Saving report...',
];

export function NewAnalysisPage() {
  const navigate = useNavigate();
  const { show } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [packagingType, setPackagingType] = useState<PackagingType>('Medicine Bottle');
  const [loading, setLoading] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function handleFileSelected(selected: File | null) {
    setFile(selected);
    if (selected) {
      const url = URL.createObjectURL(selected);
      setPreviewUrl(url);
    } else {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  }

  async function handleAnalyze() {
    setError(null);
    if (!file) {
      setError('Please upload an image first.');
      return;
    }
    const check = isValidImageFile(file);
    if (!check.ok) {
      setError(check.error ?? 'Invalid file.');
      return;
    }

    setLoading(true);
    setStageIndex(0);

    // Animate loading stages for user feedback.
    const stageTimer = setInterval(() => {
      setStageIndex((prev) => Math.min(prev + 1, loadingStages.length - 1));
    }, 2000);

    try {
      const record = await uploadAndAnalyze(file, packagingType);
      clearInterval(stageTimer);
      show('Analysis complete!', 'success');
      navigate(`/results/${record.analysis_id}`);
    } catch (err) {
      clearInterval(stageTimer);
      const message = err instanceof Error ? err.message : 'Analysis failed.';
      setError(message);
      show(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppLayout>
      <div className="mb-6 mt-2 lg:mt-0">
        <h1 className="text-2xl font-bold text-navy-700">New Packaging Analysis</h1>
        <p className="text-sm text-gray-500 mt-1">
          Upload a photo of medicine packaging to analyze its accessibility.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upload section */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-navy-700 mb-4">
            1. Upload Packaging Photo
          </h2>
          <ImageUpload
            file={file}
            previewUrl={previewUrl}
            onFileSelected={handleFileSelected}
          />
        </div>

        {/* Packaging type + analyze */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-navy-700 mb-4">
            2. Select Packaging Type
          </h2>
          <div className="grid grid-cols-2 gap-3 mb-6">
            {PACKAGING_TYPES.map((type) => {
              const Icon = packagingIcons[type];
              const selected = packagingType === type;
              return (
                <button
                  key={type}
                  onClick={() => setPackagingType(type)}
                  disabled={loading}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all disabled:opacity-60 ${
                    selected
                      ? 'border-navy-500 bg-navy-50 ring-1 ring-navy-200'
                      : 'border-gray-200 hover:border-navy-300 hover:bg-gray-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      selected ? 'bg-navy-600 text-white' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      selected ? 'text-navy-700' : 'text-gray-600'
                    }`}
                  >
                    {type}
                  </span>
                  {selected && (
                    <CheckIcon size={16} className="text-navy-600 ml-auto shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <h3 className="text-xs font-semibold text-navy-700 mb-2">
              What will be analyzed:
            </h3>
            <ul className="space-y-1.5 text-xs text-gray-600">
              <li className="flex items-center gap-2">
                <CapIcon size={14} className="text-navy-500" /> Easy-Open Cap Detection
              </li>
              <li className="flex items-center gap-2">
                <HandIcon size={14} className="text-navy-500" /> Grip Detection
              </li>
              <li className="flex items-center gap-2">
                <TabIcon size={14} className="text-navy-500" /> Opening Tab Detection
              </li>
              <li className="flex items-center gap-2">
                <BoxIcon size={14} className="text-navy-500" /> Packaging Shape Analysis
              </li>
              <li className="flex items-center gap-2">
                <HandIcon size={14} className="text-navy-500" /> One-Handed Use Assessment
              </li>
              <li className="flex items-center gap-2">
                <ShieldIcon size={14} className="text-navy-500" /> Physical Accessibility Score
              </li>
            </ul>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <Button
            onClick={handleAnalyze}
            loading={loading}
            size="lg"
            className="w-full"
            disabled={!file}
          >
            {!loading && <UploadIcon size={18} />}
            {loading ? 'Analyzing...' : 'Analyze Packaging'}
          </Button>
        </div>
      </div>

      {/* Loading overlay with stages */}
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
            <div className="flex items-center gap-3 mb-5">
              <Spinner size={24} className="text-navy-600" />
              <h3 className="font-semibold text-navy-700">Analyzing your image</h3>
            </div>
            <div className="space-y-3">
              {loadingStages.map((stage, i) => (
                <div key={stage} className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      i < stageIndex
                        ? 'bg-green-500 text-white'
                        : i === stageIndex
                        ? 'bg-navy-600 text-white'
                        : 'bg-gray-200 text-gray-400'
                    }`}
                  >
                    {i < stageIndex ? (
                      <CheckIcon size={12} />
                    ) : i === stageIndex ? (
                      <Spinner size={12} />
                    ) : (
                      <span className="text-[10px]">{i + 1}</span>
                    )}
                  </div>
                  <span
                    className={`text-sm ${
                      i <= stageIndex ? 'text-navy-700' : 'text-gray-400'
                    }`}
                  >
                    {stage}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
