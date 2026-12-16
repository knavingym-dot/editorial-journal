import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ApiError,
  deletePost,
  fetchPosts,
  togglePostFeatured,
} from '../api/client';
import { POST_CATEGORIES } from '../types';
import type { CategoryCount, Post, User } from '../types';
import { formatShortEditorialDate } from './ArticleCard';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialImage } from './EditorialImage';
import { EmptyStateIllustration } from './EmptyStateIllustration';

interface EditorialDeskViewProps {
  user: User;
  onReadPost: (postId: number) => void;
  onEditPost: (post: Post) => void;
  onCreatePost: () => void;
  onPostMutated: () => void;
}

const DESK_PAGE_SIZE = 18;

export function EditorialDeskView({
  user,
  onReadPost,
  onEditPost,
  onCreatePost,
  onPostMutated,
}: EditorialDeskViewProps) {
  const [articles, setArticles] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [categoryCounts, setCategoryCounts] = useState<CategoryCount[]>([]);
  const [featuredTotal, setFeaturedTotal] = useState(0);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'featured'>('newest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  const requestCounterRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadArticles = useCallback(
    async (offset = 0, append = false) => {
      const requestId = ++requestCounterRef.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const res = await fetchPosts({
          category: categoryFilter,
          search: debouncedSearch,
          featured: featuredOnly,
          sort: sortOrder,
          limit: DESK_PAGE_SIZE,
          offset,
        });
        if (requestId !== requestCounterRef.current) return;

        setArticles((prev) => (append ? [...prev, ...res.posts] : res.posts));
        setTotal(res.total);
        setHasMore(res.hasMore);
        setCategoryCounts(res.categoryCounts);
        setFeaturedTotal(res.featuredPosts.length);
      } catch (err) {
        if (requestId !== requestCounterRef.current) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load articles for the editorial desk.'
        );
      } finally {
        if (requestId === requestCounterRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [categoryFilter, debouncedSearch, featuredOnly, sortOrder]
  );

  useEffect(() => {
    loadArticles(0, false);
  }, [loadArticles]);

  const handleToggleFeatured = async (post: Post) => {
    setTogglingId(post.id);
    setError('');
    try {
      const { post: updated } = await togglePostFeatured(
        post.id,
        !post.isFeatured
      );
      setArticles((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      onPostMutated();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not update featured status.'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setError('');
    try {
      const deletedId = pendingDelete.id;
      await deletePost(deletedId);
      setPendingDelete(null);
      setArticles((prev) => prev.filter((item) => item.id !== deletedId));
      setTotal((prev) => Math.max(0, prev - 1));
      onPostMutated();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to delete this article.'
      );
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const libraryTotal = categoryCounts.reduce((acc, c) => acc + c.count, 0);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#1B4332] font-medium">
            Editorial Curation &amp; Archive Desk
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-950">
            Managing Editor Console
          </h1>
          <p className="mt-2 text-sm text-stone-600 max-w-2xl">
            Signed in as <strong className="text-stone-900">{user.name}</strong>.
            Curate featured stories for the magazine homepage and manage all
            published work across every section.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 shrink-0">
          <div className="text-left">
            <p className="font-mono-tabular text-2xl font-semibold text-stone-950">
              {libraryTotal || total}
            </p>
            <p className="text-xs text-stone-500">Total Published</p>
          </div>
          <div className="text-left">
            <p className="font-mono-tabular text-2xl font-semibold text-stone-950">
              {POST_CATEGORIES.length}
            </p>
            <p className="text-xs text-stone-500">Sections</p>
          </div>
          <div className="text-left">
            <p className="font-mono-tabular text-2xl font-semibold text-[#1B4332]">
              {featuredTotal}+
            </p>
            <p className="text-xs text-stone-500">Top Featured</p>
          </div>
          <button
            type="button"
            onClick={onCreatePost}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Article
          </button>
        </div>
      </header>

      {/* Filter & Curation Controls */}
      <div className="py-6 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="desk-category" className="sr-only">
            Filter by section
          </label>
          <select
            id="desk-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
          >
            <option value="All">All Sections</option>
            {POST_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label htmlFor="desk-sort" className="sr-only">
            Sort articles
          </label>
          <select
            id="desk-sort"
            value={sortOrder}
            onChange={(e) =>
              setSortOrder(e.target.value as 'newest' | 'featured')
            }
            className="px-3 py-2 text-xs sm:text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="featured">Sort: Featured First</option>
          </select>

          <button
            type="button"
            aria-pressed={featuredOnly}
            onClick={() => setFeaturedOnly((prev) => !prev)}
            className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors ${
              featuredOnly
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
            }`}
          >
            Featured Only
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search archive by headline or author..."
            aria-label="Search editorial archive"
            className="w-full pl-9 pr-9 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setDebouncedSearch('');
              }}
              aria-label="Clear archive search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-stone-400 hover:text-stone-700"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-6 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadArticles(0, false)}
            className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-8 space-y-4 animate-pulse">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="p-5 bg-white border border-stone-200 rounded-xl space-y-2.5"
            >
              <div className="h-5 w-2/3 bg-stone-200 rounded" />
              <div className="h-4 w-1/2 bg-stone-200 rounded" />
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="mt-10 bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
          <EmptyStateIllustration />
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            No articles match these editorial filters
          </h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Reset the section filter or search query to inspect the full archive.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-center justify-between text-xs text-stone-500">
            <span className="font-mono-tabular">
              Showing {articles.length} of {total} matching articles
            </span>
          </div>

          <ul className="mt-3 divide-y divide-stone-200 border-y border-stone-200">
            {articles.map((post) => (
              <li
                key={post.id}
                className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <button
                    type="button"
                    onClick={() => onReadPost(post.id)}
                    className="hidden sm:block w-24 shrink-0"
                    aria-label={`Open ${post.title}`}
                  >
                    <EditorialImage
                      src={post.coverImage}
                      alt=""
                      title={post.title}
                      loading="lazy"
                      aspectClassName="aspect-[4/3]"
                      className="rounded-lg border border-stone-200"
                    />
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      <span className="uppercase tracking-wider font-medium text-[#1B4332]">
                        {post.category}
                      </span>
                      {post.isFeatured ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="uppercase tracking-wider font-medium text-stone-900">
                            Featured
                          </span>
                        </>
                      ) : null}
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-stone-700">
                        {post.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {formatShortEditorialDate(post.createdAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {post.readMinutes} min
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onReadPost(post.id)}
                      className="mt-1 text-left font-display text-lg sm:text-xl font-semibold text-stone-950 hover:text-[#1B4332] transition-colors block"
                    >
                      {post.title}
                    </button>

                    <p className="mt-1 text-xs sm:text-sm text-stone-600 line-clamp-1">
                      {post.subtitle || post.excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={togglingId === post.id}
                    onClick={() => handleToggleFeatured(post)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      post.isFeatured
                        ? 'text-[#1B4332] bg-[#FEF9C3]/80 border-[#1B4332]/40 hover:bg-[#FEF9C3]'
                        : 'text-stone-700 bg-white border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    {post.isFeatured ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Unfeature
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        Feature
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditPost(post)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDelete(post)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {hasMore ? (
            <div className="mt-8 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadArticles(articles.length, true)}
                className="px-6 py-2.5 text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 disabled:opacity-60 transition-colors"
              >
                {loadingMore ? 'Loading more articles...' : 'Load more articles'}
              </button>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete article?"
        description={
          pendingDelete
            ? `Permanently delete "${pendingDelete.title}" by ${pendingDelete.authorName}?`
            : ''
        }
        confirmLabel="Delete Article"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
