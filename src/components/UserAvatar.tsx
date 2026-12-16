import { useEffect, useState } from 'react';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  decorative?: boolean;
  loading?: 'eager' | 'lazy';
  className?: string;
}

const PALETTES = [
  'bg-[#1B4332] text-[#FEFCE8]',
  'bg-stone-800 text-[#FEFCE8]',
  'bg-[#3F4E4F] text-[#FEFCE8]',
  'bg-[#5C4B3B] text-[#FEFCE8]',
  'bg-[#2C3E50] text-[#FEFCE8]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function pickPalette(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return PALETTES[hash % PALETTES.length];
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
};

export function UserAvatar({
  name,
  avatarUrl = '',
  size = 'sm',
  decorative = false,
  loading = 'lazy',
  className = '',
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const sizeClass = SIZE_CLASSES[size];

  if (!avatarUrl || failed) {
    const palette = pickPalette(name);
    const initials = getInitials(name);
    return (
      <span
        aria-hidden={decorative ? 'true' : undefined}
        aria-label={decorative ? undefined : `${name}'s avatar`}
        className={`inline-flex items-center justify-center rounded-full font-semibold tracking-tight shrink-0 select-none border border-black/10 ${palette} ${sizeClass} ${className}`}
      >
        {initials}
      </span>
    );
  }

  return (
    <span
      className={`inline-block rounded-full overflow-hidden bg-stone-200 border border-stone-300/80 shrink-0 ${sizeClass} ${className}`}
    >
      <img
        src={avatarUrl}
        alt={decorative ? '' : `${name}'s profile avatar`}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </span>
  );
}
