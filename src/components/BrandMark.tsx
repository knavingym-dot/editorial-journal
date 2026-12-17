import { EDITORIAL_IMAGES } from '../types';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-7 h-7',
  md: 'w-9 h-9',
  lg: 'w-12 h-12',
} as const;

export function BrandMark({
  size = 'md',
  showWordmark = true,
  className = '',
}: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <img
        src={EDITORIAL_IMAGES.brandLogo}
        alt={showWordmark ? '' : 'Folio & Ink emblem'}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        className={`${SIZE_CLASSES[size]} rounded-md object-cover mix-blend-multiply shrink-0`}
      />
      {showWordmark ? (
        <span
          className={`font-display font-semibold tracking-tight text-stone-900 whitespace-nowrap ${
            size === 'sm' ? 'text-lg' : 'text-2xl'
          }`}
        >
          Folio &amp; Ink
        </span>
      ) : null}
    </span>
  );
}
