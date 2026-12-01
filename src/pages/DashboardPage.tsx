// Dashboard with real stats from Firestore via backend API.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { AnalysisImage } from '@/components/AnalysisImage';
import { Button } from '@/components/Button';
import { ScoreRing } from '@/components/ScoreRing';
import { useAuth } from '@/hooks/useAuth';
import { fetchAnalyses } from '@/services/api';
import { formatDate, classificationColor } from '@/utils/validation';
import type { AnalysisRecord } from '@/types';
import {
  PlusIcon,
  HistoryIcon,
  DashboardIcon,
  Spinner,
} from '@/components/Icons';

export function DashboardPage() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState<AnalysisRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const records = await fetchAnalyses();
        if (active) setAnalyses(records);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load analyses.');
          setAnalyses([]);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'there';

  const stats = computeStats(analyses);

  return (
    <AppLayout>
      <div className="mb-6 mt-2 lg:mt-0">
        <h1 className="text-2xl font-bold text-navy-700">
          Welcome, {displayName}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Here&apos;s an overview of your packaging accessibility analyses.
        </p>
      </div>

      {analyses === null ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Spinner size={28} />
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      ) : analyses.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard label="Total Analyses" value={stats.total.toString()} Icon={DashboardIcon} />
            <StatCard
              label="Average Score"
              value={stats.average !== null ? `${stats.average}` : 'N/A'}
              Icon={PlusIcon}
            />
            <StatCard
              label="High Accessibility"
              value={stats.high.toString()}
              color="text-green-600"
            />
            <StatCard
              label="Moderate / Low"
              value={`${stats.moderate + stats.low}`}
              color="text-amber-600"
            />
          </div>

          {/* Classification distribution bar */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-8">
            <h2 className="text-sm font-semibold text-navy-700 mb-4">
              Accessibility Distribution
            </h2>
            <div className="flex h-4 rounded-full overflow-hidden bg-gray-100">
              {stats.total > 0 && (
                <>
                  {stats.high > 0 && (
                    <div
                      className="bg-green-500"
                      style={{ width: `${(stats.high / stats.total) * 100}%` }}
                    />
                  )}
                  {stats.moderate > 0 && (
                    <div
                      className="bg-amber-500"
                      style={{ width: `${(stats.moderate / stats.total) * 100}%` }}
                    />
                  )}
                  {stats.low > 0 && (
                    <div
                      className="bg-red-500"
                      style={{ width: `${(stats.low / stats.total) * 100}%` }}
                    />
                  )}
                </>
              )}
            </div>
            <div className="flex gap-4 mt-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500" /> High ({stats.high})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Moderate ({stats.moderate})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Low ({stats.low})
              </span>
            </div>
          </div>

          {/* Recent analyses */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-navy-700">Recent Analyses</h2>
              <Link
                to="/history"
                className="text-sm text-navy-600 font-medium hover:text-navy-700 flex items-center gap-1"
              >
                <HistoryIcon size={16} /> View All
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {analyses.slice(0, 6).map((record) => (
                <Link
                  key={record.analysis_id}
                  to={`/results/${record.analysis_id}`}
                  className="border border-gray-100 rounded-xl p-4 hover:shadow-md hover:border-navy-200 transition-all"
                >
                  <AnalysisImage
                    analysisId={record.analysis_id}
                    alt={record.packaging_type}
                    className="w-full h-28 object-cover rounded-lg mb-3 bg-gray-50"
                    placeholderClassName="w-full h-28 rounded-lg mb-3 bg-gray-50"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-navy-700 truncate">
                      {record.packaging_type}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${classificationColor(record.classification).bg} ${classificationColor(record.classification).text}`}
                    >
                      {record.classification}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    {record.overall_score !== null && (
                      <ScoreRing score={record.overall_score} size={48} />
                    )}
                    <span className="text-xs text-gray-400">
                      {formatDate(record.analysis_timestamp)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="mt-8">
        <Link to="/new-analysis">
          <Button size="lg">
            <PlusIcon size={18} /> New Packaging Analysis
          </Button>
        </Link>
      </div>
    </AppLayout>
  );
}

function StatCard({
  label,
  value,
  Icon,
  color = 'text-navy-700',
}: {
  label: string;
  value: string;
  Icon?: typeof DashboardIcon;
  color?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-gray-500 font-medium">{label}</span>
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-navy-50 text-navy-500 flex items-center justify-center">
            <Icon size={16} />
          </div>
        )}
      </div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
      <div className="w-16 h-16 rounded-full bg-navy-50 text-navy-400 flex items-center justify-center mx-auto mb-4">
        <PlusIcon size={32} />
      </div>
      <h3 className="text-lg font-semibold text-navy-700 mb-2">
        No analyses yet
      </h3>
      <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
        Start by uploading a photograph of medicine packaging to run your first
        accessibility analysis.
      </p>
      <Link to="/new-analysis">
        <Button size="lg">
          <PlusIcon size={18} /> New Packaging Analysis
        </Button>
      </Link>
    </div>
  );
}

function computeStats(analyses: AnalysisRecord[] | null) {
  if (!analyses) {
    return { total: 0, average: null, high: 0, moderate: 0, low: 0 };
  }
  const total = analyses.length;
  let sum = 0;
  let count = 0;
  let high = 0;
  let moderate = 0;
  let low = 0;
  for (const r of analyses) {
    if (r.overall_score !== null) {
      sum += r.overall_score;
      count++;
      if (r.overall_score >= 80) high++;
      else if (r.overall_score >= 50) moderate++;
      else low++;
    }
  }
  return {
    total,
    average: count > 0 ? Math.round(sum / count) : null,
    high,
    moderate,
    low,
  };
}
