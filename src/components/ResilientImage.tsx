import { useState } from 'react';
import { Scale } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  aspectClassName?: string;
}

export function ResilientImage({
  src,
  alt,
  caption,
  className = '',
  aspectClassName = 'aspect-[16/9]',
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <figure className="flex flex-col h-full">
      <div
        className={`relative overflow-hidden bg-slate-100 border border-slate-200 rounded-md ${aspectClassName} ${className}`}
      >
        {!hasError ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="w-full h-full object-cover block"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 text-center">
            <Scale className="w-8 h-8 text-blue-900" aria-hidden="true" />
            <span className="text-sm font-medium text-slate-700 max-w-xs">{alt}</span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs text-slate-500 font-serif italic">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
