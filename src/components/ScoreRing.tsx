// Circular progress indicator made with SVG.
interface ScoreRingProps {
  score: number | null; // 0-100, or null for insufficient evidence
  size?: number;
  label?: string;
}

export function ScoreRing({ score, size = 160, label }: ScoreRingProps) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = score === null ? 0 : Math.max(0, Math.min(100, score));
  const dashoffset = circumference - (pct / 100) * circumference;

  let color = '#6b7280';
  if (score !== null) {
    if (score >= 80) color = '#16a34a';
    else if (score >= 50) color = '#d97706';
    else color = '#dc2626';
  }

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={10}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashoffset}
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {score === null ? (
          <span className="text-sm font-medium text-gray-500 text-center px-4 leading-tight">
            Insufficient
            <br />
            Visual Evidence
          </span>
        ) : (
          <>
            <span className="text-4xl font-bold" style={{ color }}>
              {Math.round(score)}
            </span>
            <span className="text-xs text-gray-400 font-medium">out of 100</span>
          </>
        )}
        {label && (
          <span className="mt-1 text-xs font-medium text-gray-600">{label}</span>
        )}
      </div>
    </div>
  );
}
