import { ArrowLeft, ArrowRight, Search, X } from 'lucide-react';
import type { Post, SectionDefinition } from '../types';
import { ArticleCard, formatShortEditorialDate } from './ArticleCard';
import { EditorialImage } from './EditorialImage';
import { EmptyStateIllustration } from './EmptyStateIllustration';
import { UserAvatar } from './UserAvatar';

interface SectionPageProps {
  section: SectionDefinition;
  posts: Post[];
  total: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string;
  searchInput: string;
  sortOrder: 'newest' | 'featured';
  activeTag: string;
  onSearchChange: (value: string) => void;
  onSortChange: (sort: 'newest' | 'featured') => void;
  onClearTag: () => void;
  onClearAll: () => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onOpenPost: (postId: number) => void;
  onOpenSection: (slug: string) => void;
  onTagClick: (tag: string) => void;
  onBackHome: () => void;
}

export function SectionPage({
  section,
  posts,
  total,
  hasMore,
  loading,
  loadingMore,
  error,
  searchInput,
  sortOrder,
  activeTag,
  onSearchChange,
  onSortChange,
  onClearTag,
  onClearAll,
  onLoadMore,
  onRetry,
  onOpenPost,
  onOpenSection,
  onTagClick,
  onBackHome,
}: SectionPageProps) {
  const isFiltered = Boolean(searchInput.trim() || activeTag);
  const leadStory =
    !isFiltered && !loading && posts.length > 0
      ? posts.find((p) => p.isFeatured) || posts[0]
      : null;
  const gridPosts = leadStory
    ? posts.filter((p) => p.id !== leadStory.id)
    : posts;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Section Masthead */}
      <div className="pb-8 border-b border-stone-200">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All Magazine Sections
        </button>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs uppercase tracking-widest font-medium text-[#1B4332]">
              Magazine Section
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-stone-950 leading-[1.12] [text-wrap:balance]">
              {section.title}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
              {section.description}
            </p>
            <p className="mt-4 text-xs font-mono-tabular text-stone-500">
              {total} {total === 1 ? 'published article' : 'published articles'} ·{' '}
              {section.tagline}
            </p>
          </div>

          <div className="lg:col-span-5">
            <EditorialImage
              src={section.coverImage}
              alt={`${section.title} section editorial photograph`}
              title={section.title}
              loading="eager"
              aspectClassName="aspect-[16/9]"
              className="rounded-xl border border-stone-200"
            />
          </div>
        </div>
      </div>

      {/* Section Lead Story */}
      {leadStory ? (
        <section
          aria-labelledby="section-lead-heading"
          className="py-10 border-b border-stone-200"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6">
              <button
                type="button"
                onClick={() => onOpenPost(leadStory.id)}
                className="block w-full h-full text-left group"
                aria-label={`Read lead ${section.title} story: ${leadStory.title}`}
              >
                <EditorialImage
                  src={leadStory.coverImage}
                  alt={
                    leadStory.coverAlt ||
                    `Cover photograph for ${leadStory.title}`
                  }
                  title={leadStory.title}
                  loading="eager"
                  aspectClassName="aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[300px]"
                  className="rounded-xl border border-stone-200 group-hover:opacity-95 transition-opacity"
                />
              </button>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between py-1">
              <div>
                <p className="text-xs uppercase tracking-widest font-medium text-[#1B4332]">
                  {leadStory.isFeatured
                    ? `Featured in ${section.title}`
                    : `Latest in ${section.title}`}
                </p>
                <h2
                  id="section-lead-heading"
                  className="mt-2.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950 leading-snug [text-wrap:balance]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPost(leadStory.id)}
                    className="text-left hover:text-[#1B4332] transition-colors"
                  >
                    {leadStory.title}
                  </button>
                </h2>
                <p className="mt-3 text-base leading-relaxed text-stone-600">
                  {leadStory.subtitle || leadStory.excerpt}
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                  <UserAvatar
                    name={leadStory.authorName}
                    avatarUrl={leadStory.authorAvatarUrl}
                    size="xs"
                    decorative
                    loading="eager"
                  />
                  <span className="font-semibold text-stone-900">
                    {leadStory.authorName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {formatShortEditorialDate(leadStory.createdAt)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {leadStory.readMinutes} min read
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPost(leadStory.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
                >
                  Read Story
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Section Filter & Sort Controls */}
      <section
        aria-label={`Search and sort ${section.title}`}
        className="py-6 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => onSortChange('newest')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                sortOrder === 'newest'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:text-stone-950'
              }`}
            >
              Newest
            </button>
            <button
              type="button"
              onClick={() => onSortChange('featured')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                sortOrder === 'featured'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:text-stone-950'
              }`}
            >
              Featured
            </button>
          </div>

          {activeTag ? (
            <div className="flex items-center gap-2 text-xs text-stone-700">
              <span>
                Topic: <strong>#{activeTag}</strong>
              </span>
              <button
                type="button"
                onClick={onClearTag}
                className="text-[#1B4332] hover:underline underline-offset-4"
              >
                Clear
              </button>
            </div>
          ) : null}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={`Search ${section.title}...`}
            aria-label={`Search within ${section.title}`}
            className="w-full pl-9 pr-9 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear section search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-stone-400 hover:text-stone-700"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="mt-8 bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <p className="text-sm text-red-800">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors self-start sm:self-auto"
          >
            Retry
          </button>
        </div>
      ) : null}

      <section aria-label={`${section.title} stories`} className="pt-8">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="space-y-3">
                <div className="aspect-[4/3] bg-stone-200 rounded-xl" />
                <div className="h-3 w-28 bg-stone-200 rounded" />
                <div className="h-6 w-5/6 bg-stone-200 rounded" />
                <div className="h-4 w-full bg-stone-200 rounded" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="py-14 text-center bg-white border border-stone-200 rounded-xl px-6 space-y-4">
            <EmptyStateIllustration />
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              No stories match your filter in {section.title}
            </h2>
            <p className="text-sm text-stone-600 max-w-md mx-auto">
              Clear your search terms or topic filter to browse all {section.title}{' '}
              stories.
            </p>
            <button
              type="button"
              onClick={onClearAll}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors"
            >
              Show All {section.title}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {gridPosts.map((post) => (
                <ArticleCard
                  key={post.id}
                  post={post}
                  onOpenPost={onOpenPost}
                  onOpenSection={onOpenSection}
                  onTagClick={onTagClick}
                  loading="lazy"
                />
              ))}
            </div>

            <div className="mt-12 pt-8 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs font-mono-tabular text-stone-500">
                Showing {posts.length} of {total} articles in {section.title}
              </p>
              {hasMore ? (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={onLoadMore}
                  className="px-6 py-2.5 text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 disabled:opacity-60 transition-colors"
                >
                  {loadingMore ? 'Loading more...' : 'Load more'}
                </button>
              ) : null}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
