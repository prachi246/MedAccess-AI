// Analysis History page: search, filter, sort, view, delete.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { AnalysisImage } from '@/components/AnalysisImage';
import { Button } from '@/components/Button';
import { ScoreRing } from '@/components/ScoreRing';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { fetchAnalyses, deleteAnalysis } from '@/services/api';
import { formatDate, classificationColor } from '@/utils/validation';
import type { AnalysisRecord } from '@/types';
import {
  SearchIcon,
  TrashIcon,
  EyeIcon,
  Spinner,
  HistoryIcon,
  PlusIcon,
} from '@/components/Icons';
import { Link } from 'react-router-dom';

type SortOrder = 'latest' | 'oldest';
type FilterClass = 'all' | 'High Accessibility' | 'Moderate Accessibility' | 'Low Accessibility' | 'Insufficient Visual Evidence';

export function HistoryPage() {
  const navigate = useNavigate();
  const { show } = useToast();

  const [analyses, setAnalyses] = useState<AnalysisRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterClass>('all');
  const [sort, setSort] = useState<SortOrder>('latest');
  const [deleteTarget, setDeleteTarget] = useState<AnalysisRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadAnalyses();
  }, []);

  async function loadAnalyses() {
    try {
      const records = await fetchAnalyses();
      setAnalyses(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history.');
      setAnalyses([]);
    }
  }

  const filtered = useMemo(() => {
    if (!analyses) return [];
    let result = [...analyses];

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter((r) =>
        r.packaging_type.toLowerCase().includes(q)
      );
    }

    if (filter !== 'all') {
      result = result.filter((r) => r.classification === filter);
    }

    result.sort((a, b) => {
      if (sort === 'latest') return b.analysis_timestamp - a.analysis_timestamp;
      return a.analysis_timestamp - b.analysis_timestamp;
    });

    return result;
  }, [analyses, search, filter, sort]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAnalysis(deleteTarget.analysis_id);
      setAnalyses((prev) =>
        prev ? prev.filter((r) => r.analysis_id !== deleteTarget.analysis_id) : prev
      );
      show('Analysis deleted.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      show(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AppLayout>
      <div className="mb-6 mt-2 lg:mt-0 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-700">Analysis History</h1>
          <p className="text-sm text-gray-500 mt-1">
            View and manage your past packaging analyses.
          </p>
        </div>
        <Link to="/new-analysis">
          <Button size="sm">
            <PlusIcon size={16} /> New Analysis
          </Button>
        </Link>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-6">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <SearchIcon
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by packaging type..."
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-navy-300"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as FilterClass)}
            className="px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-navy-300 bg-white"
          >
            <option value="all">All Classifications</option>
            <option value="High Accessibility">High Accessibility</option>
            <option value="Moderate Accessibility">Moderate Accessibility</option>
            <option value="Low Accessibility">Low Accessibility</option>
            <option value="Insufficient Visual Evidence">Insufficient Evidence</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOrder)}
            className="px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-navy-300 bg-white"
          >
            <option value="latest">Sort: Latest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>
      </div>

      {analyses === null ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Spinner size={28} />
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState hasAnalyses={analyses.length > 0} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((record) => {
            const cls = classificationColor(record.classification);
            return (
              <div
                key={record.analysis_id}
                className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow"
              >
                <AnalysisImage
                  analysisId={record.analysis_id}
                  alt={record.packaging_type}
                  className="w-full h-40 object-cover bg-gray-50"
                  placeholderClassName="w-full h-40 bg-gray-50"
                />
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-navy-700 truncate">
                      {record.packaging_type}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${cls.bg} ${cls.text} shrink-0 ml-2`}
                    >
                      {record.classification}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                    {record.overall_score !== null ? (
                      <ScoreRing score={record.overall_score} size={44} />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center text-[9px] text-gray-500 text-center leading-tight">
                        N/A
                      </div>
                    )}
                    <span className="text-xs text-gray-400">
                      {formatDate(record.analysis_timestamp)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => navigate(`/results/${record.analysis_id}`)}
                    >
                      <EyeIcon size={14} /> View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(record)}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <TrashIcon size={14} />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Analysis"
        message={
          <>
            Are you sure you want to delete this analysis for{' '}
            <strong>{deleteTarget?.packaging_type}</strong>? This will remove the
            record and its stored image. This action cannot be undone.
          </>
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </AppLayout>
  );
}

function EmptyState({ hasAnalyses }: { hasAnalyses: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
      <div className="w-16 h-16 rounded-full bg-navy-50 text-navy-400 flex items-center justify-center mx-auto mb-4">
        <HistoryIcon size={32} />
      </div>
      <h3 className="text-lg font-semibold text-navy-700 mb-2">
        {hasAnalyses ? 'No results match your filters' : 'No analyses yet'}
      </h3>
      <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
        {hasAnalyses
          ? 'Try adjusting your search or filter criteria.'
          : 'Start by running your first packaging accessibility analysis.'}
      </p>
      {!hasAnalyses && (
        <Link to="/new-analysis">
          <Button size="lg">
            <PlusIcon size={18} /> New Packaging Analysis
          </Button>
        </Link>
      )}
    </div>
  );
}
