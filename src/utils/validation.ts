// Validation helpers for forms and file uploads.
import type { PackagingType } from '@/types';

export const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

export const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB

export function isValidImageFile(file: File): { ok: boolean; error?: string } {
  if (!file) return { ok: false, error: 'No file selected.' };
  if (file.size === 0) return { ok: false, error: 'The file is empty.' };
  if (file.size > MAX_IMAGE_SIZE) {
    return { ok: false, error: 'The file is too large. Maximum 10 MB.' };
  }
  const lowerName = file.name.toLowerCase();
  const hasValidExt = SUPPORTED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasValidMime =
    SUPPORTED_IMAGE_TYPES.includes(file.type) || file.type === '';
  if (!hasValidExt || !hasValidMime) {
    return {
      ok: false,
      error: 'Unsupported format. Use JPG, PNG, or WEBP.',
    };
  }
  return { ok: true };
}

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required.';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email.trim())) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 6)
    return 'Password must be at least 6 characters long.';
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(ts: number | string): string {
  if (typeof ts === 'string') return ts;
  return new Date(ts * 1000).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function classificationColor(classification: string): {
  bg: string;
  text: string;
  ring: string;
} {
  switch (classification) {
    case 'High Accessibility':
      return { bg: 'bg-green-50', text: 'text-green-700', ring: 'text-green-500' };
    case 'Moderate Accessibility':
      return { bg: 'bg-amber-50', text: 'text-amber-700', ring: 'text-amber-500' };
    case 'Low Accessibility':
      return { bg: 'bg-red-50', text: 'text-red-700', ring: 'text-red-500' };
    default:
      return { bg: 'bg-gray-50', text: 'text-gray-600', ring: 'text-gray-400' };
  }
}

export function scoreColor(score: number | null): string {
  if (score === null) return '#6b7280';
  if (score >= 80) return '#16a34a';
  if (score >= 50) return '#d97706';
  return '#dc2626';
}

export const VALID_PACKAGING_TYPES: PackagingType[] = [
  'Medicine Bottle',
  'Blister Pack',
  'Medicine Strip',
  'Medicine Box',
  'Other',
];
