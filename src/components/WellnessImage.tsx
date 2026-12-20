import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface WellnessImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function WellnessImage({ src, alt, className = '', fallbackLabel }: WellnessImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FAF0F4] via-[#F4DDE6] to-[#EED8E2] text-[#6F545F] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-7 h-7 opacity-60 mb-1.5" />
        {fallbackLabel && <span className="text-xs font-medium">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
