// API client for communicating with the Python backend.
import type { AnalysisRecord } from '@/types';
import { auth } from './firebase';

// Relative by default: the Vite dev server proxies `/api` to the FastAPI
// backend, so the browser never needs the backend's own URL.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function getIdToken(): Promise<string> {
  if (!auth || !auth.currentUser) {
    throw new Error('You must be signed in to perform this action.');
  }
  const { getIdToken } = await import('firebase/auth');
  return getIdToken(auth.currentUser, true);
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getIdToken();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      detail = data.detail ?? detail;
    } catch {
      // ignore parse error
    }
    throw new Error(detail);
  }

  if (response.headers.get('content-type')?.includes('application/json')) {
    return response.json() as Promise<T>;
  }
  return undefined as unknown as T;
}

export async function uploadAndAnalyze(
  file: File,
  packagingType: string
): Promise<AnalysisRecord> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('packaging_type', packagingType);
  return apiRequest<AnalysisRecord>('/analyze', {
    method: 'POST',
    body: formData,
  });
}

export async function fetchAnalyses(): Promise<AnalysisRecord[]> {
  const result = await apiRequest<{ analyses: AnalysisRecord[] }>('/analyses');
  return result.analyses;
}

export async function fetchAnalysis(analysisId: string): Promise<AnalysisRecord> {
  return apiRequest<AnalysisRecord>(`/analyses/${analysisId}`);
}

export async function deleteAnalysis(analysisId: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(`/analyses/${analysisId}`, {
    method: 'DELETE',
  });
}

export async function downloadPdf(analysisId: string): Promise<Blob> {
  const token = await getIdToken();
  const response = await fetch(
    `${API_BASE_URL}/analyses/${analysisId}/pdf`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!response.ok) {
    let detail = 'PDF download failed';
    try {
      const data = await response.json();
      detail = data.detail ?? detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return response.blob();
}

export async function fetchAnalysisImage(analysisId: string): Promise<Blob> {
  const token = await getIdToken();
  const response = await fetch(
    `${API_BASE_URL}/analyses/${analysisId}/image`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!response.ok) {
    let detail = 'Image could not be loaded.';
    try {
      const data = await response.json();
      detail = data.detail ?? detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return response.blob();
}

export async function updateProfileName(name: string): Promise<void> {
  await apiRequest<{ updated: boolean }>('/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
}

export async function checkHealth(): Promise<{
  status: string;
  gemini_configured: boolean;
  firebase_configured: boolean;
}> {
  const response = await fetch(`${API_BASE_URL}/health`);
  return response.json();
}
