// Analysis Results page: display full report with six feature cards.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { AnalysisImage } from '@/components/AnalysisImage';
import { Button } from '@/components/Button';
import { ScoreRing } from '@/components/ScoreRing';
import { useToast } from '@/components/Toast';
import { fetchAnalysis, downloadPdf } from '@/services/api';
import { formatDate, classificationColor, scoreColor } from '@/utils/validation';
import type { AnalysisRecord, FeatureAssessment } from '@/types';
import {
  ArrowLeftIcon,
  DownloadIcon,
  Spinner,
  CheckIcon,
  AlertIcon,
  CapIcon,
  HandIcon,
  TabIcon,
  BoxIcon,
  ShieldIcon,
} from '@/components/Icons';

const featureIcons: Record<string, typeof CapIcon> = {
  'Easy-Open Cap Detection': CapIcon,
  'Grip Detection': HandIcon,
  'Opening Tab Detection': TabIcon,
  'Packaging Shape Analysis': BoxIcon,
  'One-Handed Use Assessment': HandIcon,
};

export function ResultsPage() {
  const { analysisId } = useParams<{ analysisId: string }>();
  const navigate = useNavigate();
  const { show } = useToast();

  const [record, setRecord] = useState<AnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    if (!analysisId) return;
    let active = true;
    (async () => {
      try {
        const data = await fetchAnalysis(analysisId);
        if (active) setRecord(data);
      } catch (err) {
        if (active)
          setError(err instanceof Error ? err.message : 'Failed to load analysis.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [analysisId]);

  async function handleDownloadPdf() {
    if (!analysisId) return;
    setPdfLoading(true);
    try {
      const blob = await downloadPdf(analysisId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medaccess-report-${analysisId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      show('PDF downloaded.', 'success');
    } catch (err) {
      show(err instanceof Error ? err.message : 'PDF download failed.', 'error');
    } finally {
      setPdfLoading(false);
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Spinner size={28} />
        </div>
      </AppLayout>
    );
  }

  if (error || !record) {
    return (
      <AppLayout>
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 mb-4">
          {error ?? 'Analysis not found.'}
        </div>
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          <ArrowLeftIcon size={18} /> Back to Dashboard
        </Button>
      </AppLayout>
    );
  }

  const cls = classificationColor(record.classification);

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-6 mt-2 lg:mt-0 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-700">Analysis Results</h1>
          <p className="text-sm text-gray-500 mt-1">
            {record.packaging_type} &middot; {formatDate(record.analysis_timestamp)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            <ArrowLeftIcon size={18} /> Dashboard
          </Button>
          <Button variant="secondary" onClick={handleDownloadPdf} loading={pdfLoading}>
            {!pdfLoading && <DownloadIcon size={18} />} Download PDF
          </Button>
        </div>
      </div>

      {/* Overview card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
        <div className="grid md:grid-cols-3 gap-6 items-center">
          <div className="flex justify-center">
            <AnalysisImage
              analysisId={record.analysis_id}
              alt={record.packaging_type}
              className="max-h-56 rounded-xl border border-gray-200 object-contain"
              placeholderClassName="w-48 h-48 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400"
              placeholderText="No image"
            />
          </div>
          <div className="flex justify-center">
            <ScoreRing score={record.overall_score} size={180} />
          </div>
          <div className="space-y-3">
            <div>
              <span className="text-xs text-gray-500 font-medium">Classification</span>
              <div
                className={`mt-1 inline-block px-3 py-1 rounded-full text-sm font-medium ${cls.bg} ${cls.text}`}
              >
                {record.classification}
              </div>
            </div>
            <div>
              <span className="text-xs text-gray-500 font-medium">Packaging Type</span>
              <p className="text-sm text-navy-700 font-medium">{record.packaging_type}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500 font-medium">Analysis Date</span>
              <p className="text-sm text-gray-700">
                {formatDate(record.analysis_timestamp)}
              </p>
            </div>
          </div>
        </div>

        {record.summary && (
          <div className="mt-6 pt-6 border-t border-gray-100">
            <h3 className="text-sm font-semibold text-navy-700 mb-2">AI Summary</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{record.summary}</p>
          </div>
        )}
      </div>

      {/* Insufficient evidence / excluded features notice */}
      {record.excluded_features.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 mb-6">
          <h3 className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-2">
            <AlertIcon size={16} className="text-amber-600" />
            {record.overall_score === null
              ? 'Insufficient Visual Evidence'
              : 'Features Excluded From the Score'}
          </h3>
          <p className="text-xs text-amber-800 leading-relaxed mb-2">
            {record.overall_score === null
              ? 'There was not enough clear visual evidence in this photograph to assess enough features, so no overall accessibility score was calculated. This is reported honestly rather than estimated.'
              : 'The overall score is calculated only from features that could be reliably assessed. The following features were excluded (not applicable or insufficient visual evidence); their weights were removed and the remaining weights re-normalized:'}
          </p>
          <ul className="space-y-1">
            {record.excluded_features.map((name, i) => (
              <li key={i} className="text-xs text-amber-800 flex items-start gap-2">
                <span className="text-amber-500 mt-0.5">&bull;</span>
                <span>{name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Feature cards */}
      <h2 className="text-lg font-bold text-navy-700 mb-4">Feature Assessments</h2>
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {record.features.map((feature) => (
          <FeatureCard key={feature.name} feature={feature} />
        ))}
      </div>

      {/* Lists */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <ListCard
          title="Positive Accessibility Features"
          items={record.positive_features}
          icon={<CheckIcon size={16} className="text-green-600" />}
          bgColor="bg-green-50"
          borderColor="border-green-200"
        />
        <ListCard
          title="Accessibility Challenges"
          items={record.accessibility_challenges}
          icon={<AlertIcon size={16} className="text-amber-600" />}
          bgColor="bg-amber-50"
          borderColor="border-amber-200"
        />
        <ListCard
          title="Improvement Recommendations"
          items={record.recommendations}
          icon={<ShieldIcon size={16} className="text-navy-600" />}
          bgColor="bg-navy-50"
          borderColor="border-navy-200"
        />
      </div>

      {/* Disclaimer */}
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-5 mb-6">
        <h3 className="text-sm font-semibold text-navy-700 mb-2 flex items-center gap-2">
          <AlertIcon size={16} className="text-amber-600" />
          AI Visual Estimate Disclaimer
        </h3>
        <p className="text-xs text-gray-600 leading-relaxed">
          This report is generated by AI image analysis and reflects only what is
          visible in the photograph. It is not a physical usability test and does
          not measure actual opening force, material strength, or real-world
          one-handed usability. Confidence levels are AI estimates. For critical
          accessibility decisions, conduct physical testing.
        </p>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          <ArrowLeftIcon size={18} /> Back to Dashboard
        </Button>
        <Button variant="secondary" onClick={handleDownloadPdf} loading={pdfLoading}>
          {!pdfLoading && <DownloadIcon size={18} />} Download PDF Report
        </Button>
      </div>
    </AppLayout>
  );
}

function FeatureCard({ feature }: { feature: FeatureAssessment }) {
  const Icon = featureIcons[feature.name] ?? BoxIcon;
  const isNotApplicable = !feature.applicable || feature.status === 'Not Applicable';
  const cannotDetermine = feature.status === 'Cannot Determine';
  const hasScore = feature.applicable && feature.score !== null && !isNotApplicable && !cannotDetermine;
  const color = scoreColor(feature.score);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-600 flex items-center justify-center shrink-0">
          <Icon size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-navy-700">{feature.name}</h3>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                isNotApplicable
                  ? 'bg-gray-100 text-gray-500'
                  : cannotDetermine
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-navy-50 text-navy-700'
              }`}
            >
              {feature.status}
            </span>
            {feature.confidence && (
              <span className="text-xs text-gray-400">
                Confidence: {feature.confidence}
              </span>
            )}
          </div>
        </div>
        {hasScore && (
          <div className="text-right shrink-0">
            <div className="text-2xl font-bold" style={{ color }}>
              {Math.round(feature.score ?? 0)}
            </div>
            <div className="text-[10px] text-gray-400">/ 100</div>
          </div>
        )}
      </div>

      <div className="space-y-2 text-xs">
        {feature.observation && (
          <div>
            <span className="font-semibold text-navy-700">Observation: </span>
            <span className="text-gray-600">{feature.observation}</span>
          </div>
        )}
        {feature.reasoning && (
          <div>
            <span className="font-semibold text-navy-700">Reasoning: </span>
            <span className="text-gray-600">{feature.reasoning}</span>
          </div>
        )}
        {feature.recommendation && (
          <div>
            <span className="font-semibold text-navy-700">Recommendation: </span>
            <span className="text-gray-600">{feature.recommendation}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ListCard({
  title,
  items,
  icon,
  bgColor,
  borderColor,
}: {
  title: string;
  items: string[];
  icon: React.ReactNode;
  bgColor: string;
  borderColor: string;
}) {
  return (
    <div className={`rounded-xl border ${borderColor} ${bgColor} p-5`}>
      <h3 className="text-sm font-semibold text-navy-700 mb-3 flex items-center gap-2">
        {icon}
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-gray-500">None identified.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="text-xs text-gray-700 flex items-start gap-2">
              <span className="text-gray-400 mt-0.5">&bull;</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
