// Renders a user's analysis image fetched through the authenticated API.
//
// A plain <img src="..."> cannot attach the Firebase ID token required by the
// backend image endpoint, so the image is downloaded with an Authorization
// header and displayed from a temporary object URL. The object URL is revoked
// when the component unmounts or the analysis changes.
import { useEffect, useState } from 'react';
import { fetchAnalysisImage } from '@/services/api';

interface AnalysisImageProps {
  analysisId: string;
  alt: string;
  className?: string;
  placeholderClassName?: string;
  placeholderText?: string;
}

export function AnalysisImage({
  analysisId,
  alt,
  className,
  placeholderClassName,
  placeholderText,
}: AnalysisImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let url: string | null = null;

    setObjectUrl(null);

    (async () => {
      try {
        const blob = await fetchAnalysisImage(analysisId);
        if (!active) return;
        url = URL.createObjectURL(blob);
        setObjectUrl(url);
      } catch {
        if (active) setObjectUrl(null);
      }
    })();

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [analysisId]);

  if (!objectUrl) {
    return (
      <div className={placeholderClassName ?? className}>
        {placeholderText && (
          <span className="text-xs text-gray-400">{placeholderText}</span>
        )}
      </div>
    );
  }

  return <img src={objectUrl} alt={alt} className={className} />;
}
