import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ApiError, createPost, updatePost } from '../api/client';
import { CURATED_COVERS, POST_CATEGORIES } from '../types';
import type { Post, UserRole } from '../types';
import { EditorialImage } from './EditorialImage';

interface PostEditorProps {
  initialPost?: Post | null;
  userRole: UserRole;
  onCancel: () => void;
  onSaved: (post: Post) => void;
}

export function PostEditor({
  initialPost,
  userRole,
  onCancel,
  onSaved,
}: PostEditorProps) {
  const isEditing = Boolean(initialPost);
  const isEditor = userRole === 'editor';

  const [title, setTitle] = useState(initialPost?.title || '');
  const [subtitle, setSubtitle] = useState(
    initialPost?.subtitle || initialPost?.excerpt || ''
  );
  const [category, setCategory] = useState(initialPost?.category || 'Essays');
  const [tagsInput, setTagsInput] = useState(
    initialPost?.tags.join(', ') || ''
  );
  const [coverImage, setCoverImage] = useState(initialPost?.coverImage || '');
  const [coverAlt, setCoverAlt] = useState(initialPost?.coverAlt || '');
  const [coverCaption, setCoverCaption] = useState(
    initialPost?.coverCaption || ''
  );
  const [coverCredit, setCoverCredit] = useState(
    initialPost?.coverCredit || ''
  );
  const [isFeatured, setIsFeatured] = useState(
    Boolean(initialPost?.isFeatured)
  );
  const [previewStatus, setPreviewStatus] = useState<
    'empty' | 'loaded' | 'error'
  >(initialPost?.coverImage ? 'loaded' : 'empty');
  const [body, setBody] = useState(initialPost?.body || '');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  const estimatedMinutes = Math.max(1, Math.ceil(wordCount / 220));
  const trimmedCover = coverImage.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const localErrors: Record<string, string> = {};
    if (title.trim().length < 4) {
      localErrors.title = 'Title must be at least 4 characters long.';
    }
    if (subtitle.trim().length > 220) {
      localErrors.subtitle = 'Subtitle must be 220 characters or fewer.';
    }
    if (body.trim().length < 20) {
      localErrors.body = 'Article content must be at least 20 characters long.';
    }
    if (trimmedCover && !trimmedCover.startsWith('/src/assets/images/')) {
      try {
        const parsed = new URL(trimmedCover);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          localErrors.coverImage =
            'Cover image URL must begin with http:// or https://.';
        }
      } catch {
        localErrors.coverImage =
          'Cover image URL must begin with http:// or https://.';
      }
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setErrorMessage(Object.values(localErrors)[0]);
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
      .filter((t) => t.length >= 2);

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        excerpt: subtitle.trim(),
        category,
        tags: parsedTags,
        coverImage: trimmedCover,
        coverAlt: coverAlt.trim(),
        coverCaption: coverCaption.trim(),
        coverCredit: coverCredit.trim(),
        ...(isEditor ? { isFeatured } : {}),
        body: body.trim(),
      };

      const result = initialPost
        ? await updatePost(initialPost.id, payload)
        : await createPost(payload);

      onSaved(result.post);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setErrorMessage('Unable to save your article. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Cancel
        </button>
        <span className="text-xs font-mono-tabular text-stone-500">
          {wordCount} words · {estimatedMinutes} min read
        </span>
      </div>

      <header className="mt-8">
        <p className="text-xs uppercase tracking-widest text-stone-500">
          {isEditing ? 'Edit Published Article' : 'New Editorial Draft'}
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-stone-950">
          {isEditing ? 'Revise your article' : 'Write a new article'}
        </h1>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-6 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {errorMessage}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
        <div>
          <label
            htmlFor="post-title"
            className="block text-xs font-medium text-stone-700 mb-1.5"
          >
            Headline
          </label>
          <input
            id="post-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="An evocative, clear headline..."
            maxLength={160}
            className="w-full px-4 py-3 font-display text-xl text-stone-950 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
            required
          />
          {fieldErrors.title ? (
            <p className="mt-1.5 text-xs text-red-700">{fieldErrors.title}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="post-subtitle"
            className="block text-xs font-medium text-stone-700 mb-1.5"
          >
            Subtitle / Standfirst{' '}
            <span className="text-stone-400">
              (optional — also used as the summary card deck)
            </span>
          </label>
          <input
            id="post-subtitle"
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="A concise deck introducing the argument or scene..."
            maxLength={220}
            className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
          />
          {fieldErrors.subtitle ? (
            <p className="mt-1.5 text-xs text-red-700">
              {fieldErrors.subtitle}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="post-category"
              className="block text-xs font-medium text-stone-700 mb-1.5"
            >
              Magazine Section
            </label>
            <select
              id="post-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
            >
              {POST_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category ? (
              <p className="mt-1.5 text-xs text-red-700">
                {fieldErrors.category}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="post-tags"
              className="block text-xs font-medium text-stone-700 mb-1.5"
            >
              Tags <span className="text-stone-400">(comma-separated)</span>
            </label>
            <input
              id="post-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="typography, architecture, craft"
              className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
            />
          </div>
        </div>

        {/* Cover Image Selection + Metadata + Live Preview */}
        <div className="space-y-4 bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="post-cover"
              className="block text-xs font-medium text-stone-700"
            >
              Lead Photograph{' '}
              <span className="text-stone-400">
                (choose from archive or paste URL)
              </span>
            </label>
            {trimmedCover ? (
              <button
                type="button"
                onClick={() => setCoverImage('')}
                className="text-xs text-stone-500 hover:text-stone-900 underline underline-offset-2"
              >
                Clear cover
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-64 overflow-y-auto pr-1">
            {CURATED_COVERS.map((item) => {
              const selected = trimmedCover === item.url;
              return (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => setCoverImage(selected ? '' : item.url)}
                  className={`text-left rounded-lg overflow-hidden border transition-all ${
                    selected
                      ? 'border-[#1B4332] ring-2 ring-[#1B4332]/25'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <EditorialImage
                    src={item.url}
                    alt={item.label}
                    loading="lazy"
                    aspectClassName="aspect-[4/3]"
                  />
                  <span className="block px-2 py-1.5 text-[11px] font-medium text-stone-700 truncate bg-white">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <input
              id="post-cover"
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="Or paste an https:// image URL to preview..."
              aria-describedby={
                fieldErrors.coverImage ? 'post-cover-error' : undefined
              }
              className="w-full px-3.5 py-2 text-xs sm:text-sm text-stone-800 bg-[#FEFCE8]/40 border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
            />
            {fieldErrors.coverImage ? (
              <p id="post-cover-error" className="mt-1.5 text-xs text-red-700">
                {fieldErrors.coverImage}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="post-cover-alt"
                className="block text-xs font-medium text-stone-700 mb-1"
              >
                Descriptive Alt Text{' '}
                <span className="text-stone-400">(accessibility)</span>
              </label>
              <input
                id="post-cover-alt"
                type="text"
                value={coverAlt}
                onChange={(e) => setCoverAlt(e.target.value)}
                placeholder="Describe what appears in the photograph..."
                maxLength={240}
                className="w-full px-3 py-2 text-xs sm:text-sm text-stone-800 bg-[#FEFCE8]/30 border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="post-cover-credit"
                className="block text-xs font-medium text-stone-700 mb-1"
              >
                Image Credit <span className="text-stone-400">(optional)</span>
              </label>
              <input
                id="post-cover-credit"
                type="text"
                value={coverCredit}
                onChange={(e) => setCoverCredit(e.target.value)}
                placeholder="Photographer or archive name"
                maxLength={120}
                className="w-full px-3 py-2 text-xs sm:text-sm text-stone-800 bg-[#FEFCE8]/30 border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="post-cover-caption"
              className="block text-xs font-medium text-stone-700 mb-1"
            >
              Image Caption <span className="text-stone-400">(optional)</span>
            </label>
            <input
              id="post-cover-caption"
              type="text"
              value={coverCaption}
              onChange={(e) => setCoverCaption(e.target.value)}
              placeholder="Editorial context printed underneath the lead image..."
              maxLength={240}
              className="w-full px-3 py-2 text-xs sm:text-sm text-stone-800 bg-[#FEFCE8]/30 border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          {/* Live Cover Preview */}
          <div className="pt-2">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-stone-600">
                Live Cover Preview
              </span>
              <span className="text-[11px] text-stone-500">
                {!trimmedCover
                  ? 'Typographic fallback will be shown'
                  : previewStatus === 'error'
                    ? 'Preview failed to load — fallback will display'
                    : 'Cropped to 16:9'}
              </span>
            </div>
            <EditorialImage
              src={trimmedCover}
              alt={coverAlt.trim() || title.trim() || 'Article cover preview'}
              title={title.trim() || 'Article Preview'}
              loading="eager"
              aspectClassName="aspect-[16/9]"
              onStatusChange={setPreviewStatus}
              className="rounded-xl border border-stone-200"
            />
          </div>
        </div>

        {isEditor ? (
          <div className="bg-white border border-stone-200 rounded-xl p-4 flex items-start gap-3">
            <input
              id="post-featured"
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-stone-300 text-[#1B4332] focus:ring-[#1B4332]"
            />
            <div>
              <label
                htmlFor="post-featured"
                className="text-sm font-medium text-stone-900 cursor-pointer"
              >
                Feature this story on the magazine homepage
              </label>
              <p className="text-xs text-stone-500 mt-0.5">
                Editor privilege: featured stories appear in the curated
                showcase and top of Featured sorting.
              </p>
            </div>
          </div>
        ) : null}

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="post-body"
              className="block text-xs font-medium text-stone-700"
            >
              Article Body
            </label>
            <span className="text-[11px] text-stone-500">
              Supports paragraphs, ## subheadings, &gt; blockquotes, and lists
            </span>
          </div>
          <textarea
            id="post-body"
            rows={14}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Begin writing your article here..."
            className="w-full px-4 py-3.5 text-base leading-relaxed text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none resize-y"
            required
          />
          {fieldErrors.body ? (
            <p className="mt-1.5 text-xs text-red-700">{fieldErrors.body}</p>
          ) : null}
        </div>

        <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="px-4 py-2.5 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {submitting
              ? isEditing
                ? 'Saving Changes...'
                : 'Publishing...'
              : isEditing
                ? 'Save Changes'
                : 'Publish Article'}
          </button>
        </div>
      </form>
    </section>
  );
}
