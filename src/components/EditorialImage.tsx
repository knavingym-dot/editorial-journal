import { useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  aspectClassName?: string;
  loading?: 'eager' | 'lazy';
  onStatusChange?: (status: 'empty' | 'loaded' | 'error') => void;
}

export function EditorialImage({
  src,
  alt,
  title,
  className = '',
  aspectClassName = 'aspect-[4/3]',
  loading = 'lazy',
  onStatusChange,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);
  const statusCallbackRef = useRef(onStatusChange);
  statusCallbackRef.current = onStatusChange;

  useEffect(() => {
    setFailed(false);
    if (!src) {
      statusCallbackRef.current?.('empty');
    }
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#FEF9C3]/65 via-stone-50 to-stone-200/75 border border-stone-200 text-stone-500 p-6 text-center max-w-full ${aspectClassName} ${className}`}
      >
        <BookOpen className="w-6 h-6 text-stone-400 mb-2.5" aria-hidden="true" />
        {title ? (
          <p className="font-display text-base text-stone-700 max-w-xs line-clamp-2">
            {title}
          </p>
        ) : (
          <p className="text-xs text-stone-500">
            {failed ? 'Image could not be loaded' : 'No cover image selected'}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-stone-100 max-w-full ${aspectClassName} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => onStatusChange?.('loaded')}
        onError={() => {
          setFailed(true);
          onStatusChange?.('error');
        }}
        className="w-full h-full object-cover transition-transform duration-300 ease-out"
      />
    </div>
  );
}
