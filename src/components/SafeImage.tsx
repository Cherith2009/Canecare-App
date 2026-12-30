import { useState } from 'react';
import { Sprout } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E8F2EC] via-[#EEF2EB] to-[#E6F1F5] text-[#4E5F54] ${className}`}
      >
        <Sprout className="h-10 w-10 text-[#1A6B3C]/60" strokeWidth={1.5} />
        {fallbackLabel ? (
          <span className="mt-2 text-xs font-medium text-[#4E5F54]">{fallbackLabel}</span>
        ) : null}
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
