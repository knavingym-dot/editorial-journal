import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../types';

interface EmptyStateIllustrationProps {
  className?: string;
}

export function EmptyStateIllustration({
  className = '',
}: EmptyStateIllustrationProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className={`w-40 h-28 mx-auto rounded-xl border border-stone-200 bg-[#FEF9C3]/60 flex items-center justify-center ${className}`}
      >
        <BookOpen className="w-8 h-8 text-stone-400" />
      </div>
    );
  }

  return (
    <div
      className={`w-48 sm:w-56 mx-auto aspect-[4/3] rounded-xl overflow-hidden border border-stone-200/90 bg-[#FCFAF2] ${className}`}
    >
      <img
        src={EDITORIAL_IMAGES.emptyState}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
