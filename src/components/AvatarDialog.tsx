import { useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { ApiError, updateUserAvatar } from '../api/client';
import type { User } from '../types';
import { UserAvatar } from './UserAvatar';

interface AvatarDialogProps {
  open: boolean;
  user: User;
  onClose: () => void;
  onUpdated: (user: User) => void;
}

export function AvatarDialog({
  open,
  user,
  onClose,
  onUpdated,
}: AvatarDialogProps) {
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [imageData, setImageData] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setAvatarUrl(user.avatarUrl || '');
      setImageData('');
      setError('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [open, user.avatarUrl]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      e.target.value = '';
      setError('Please choose a PNG, JPEG, or WebP image file.');
      return;
    }
    if (file.size > 1024 * 1024) {
      e.target.value = '';
      setError('Image file must be 1 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setError('');
        setImageData(reader.result);
      }
    };
    reader.onerror = () => {
      setError('Could not read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedUrl = avatarUrl.trim();
    if (
      !imageData &&
      trimmedUrl &&
      !trimmedUrl.startsWith('/src/assets/images/') &&
      !trimmedUrl.startsWith('/api/avatars/')
    ) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('Avatar URL must begin with http:// or https://.');
          return;
        }
      } catch {
        setError('Avatar URL must begin with http:// or https://.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = imageData
        ? { avatarImageData: imageData }
        : { avatarUrl: trimmedUrl };
      const res = await updateUserAvatar(payload);
      onUpdated(res.user);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to update your avatar right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetFallback = async () => {
    setError('');
    setSaving(true);
    try {
      const res = await updateUserAvatar({ avatarUrl: '' });
      onUpdated(res.user);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reset your avatar right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const previewSrc = imageData || avatarUrl.trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-dialog-title"
    >
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-xl shadow-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500">
              Profile Photo
            </p>
            <h2
              id="avatar-dialog-title"
              className="mt-1 font-display text-2xl font-semibold text-stone-900"
            >
              Update your avatar
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close avatar dialog"
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-4 p-4 rounded-xl bg-[#FEFCE8] border border-stone-200">
          <UserAvatar
            name={user.name}
            avatarUrl={previewSrc}
            size="lg"
            loading="eager"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-stone-900 truncate">
              {user.name}
            </p>
            <p className="text-xs text-stone-600 mt-0.5">
              {previewSrc
                ? 'Live avatar preview'
                : 'Using generated monogram fallback'}
            </p>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 px-3.5 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Upload Image File{' '}
              <span className="text-stone-400">(PNG, JPEG, WebP · max 1 MB)</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="sr-only"
              id="avatar-file-upload"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Choose image file
            </button>
            {imageData ? (
              <button
                type="button"
                onClick={() => {
                  setImageData('');
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                className="ml-3 text-xs text-stone-500 hover:text-stone-900 underline underline-offset-2"
              >
                Clear upload
              </button>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="avatar-url-input"
              className="block text-xs font-medium text-stone-700 mb-1.5"
            >
              Or Paste Avatar Image URL
            </label>
            <input
              id="avatar-url-input"
              type="url"
              value={avatarUrl}
              onChange={(e) => {
                setImageData('');
                setAvatarUrl(e.target.value);
              }}
              placeholder="https://example.com/portrait.jpg"
              className="w-full px-3.5 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResetFallback}
              disabled={saving}
              className="text-xs font-medium text-stone-600 hover:text-stone-950 underline underline-offset-4"
            >
              Use generated fallback
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Avatar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
