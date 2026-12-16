import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  ApiError,
  fetchCurrentUser,
  fetchPostById,
  fetchPosts,
  logoutUser,
  setAuthToken,
} from './api/client';
import { ArticleCard, formatShortEditorialDate } from './components/ArticleCard';
import { AuthPage } from './components/AuthPage';
import { EditorialDeskView } from './components/EditorialDeskView';
import { EditorialImage } from './components/EditorialImage';
import { EmptyStateIllustration } from './components/EmptyStateIllustration';
import { Header } from './components/Header';
import type { AppView } from './components/Header';
import { MyPostsView } from './components/MyPostsView';
import { PostDetail } from './components/PostDetail';
import { PostEditor } from './components/PostEditor';
import { SectionPage } from './components/SectionPage';
import { UserAvatar } from './components/UserAvatar';
import {
  POST_CATEGORIES,
  SECTION_META,
  getSectionByCategory,
  getSectionBySlug,
} from './types';
import type { CategoryCount, Post, User } from './types';

const PAGE_SIZE = 12;

type ParsedRoute =
  | { type: 'root' }
  | { type: 'section'; slug: string }
  | { type: 'login'; redirectTo: string | null }
  | { type: 'signup'; redirectTo: string | null }
  | { type: 'my-posts' }
  | { type: 'editorial' }
  | { type: 'create' }
  | { type: 'post'; postId: number }
  | { type: 'edit'; postId: number };

function sanitizeInternalRedirect(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return null;
  }
  if (trimmed === '/login' || trimmed === '/signup') {
    return null;
  }
  return trimmed;
}

function parseLocation(pathname: string, search: string): ParsedRoute {
  const cleanPath =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  if (cleanPath === '/login') {
    const params = new URLSearchParams(search);
    return {
      type: 'login',
      redirectTo: sanitizeInternalRedirect(params.get('redirect')),
    };
  }

  if (cleanPath === '/signup') {
    const params = new URLSearchParams(search);
    return {
      type: 'signup',
      redirectTo: sanitizeInternalRedirect(params.get('redirect')),
    };
  }

  if (cleanPath === '/my-posts') {
    return { type: 'my-posts' };
  }

  if (cleanPath === '/editorial') {
    return { type: 'editorial' };
  }

  if (cleanPath === '/write') {
    return { type: 'create' };
  }

  const sectionMatch = /^\/section\/([a-z0-9-]+)$/.exec(cleanPath);
  if (sectionMatch && getSectionBySlug(sectionMatch[1])) {
    return { type: 'section', slug: sectionMatch[1] };
  }

  const editMatch = /^\/posts\/(\d+)\/edit$/.exec(cleanPath);
  if (editMatch) {
    return { type: 'edit', postId: Number(editMatch[1]) };
  }

  const postMatch = /^\/posts\/(\d+)$/.exec(cleanPath);
  if (postMatch) {
    return { type: 'post', postId: Number(postMatch[1]) };
  }

  return { type: 'root' };
}

function isProtectedRoute(route: ParsedRoute): boolean {
  return (
    route.type === 'my-posts' ||
    route.type === 'editorial' ||
    route.type === 'create' ||
    route.type === 'edit'
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [route, setRoute] = useState<ParsedRoute>(() =>
    parseLocation(window.location.pathname, window.location.search)
  );
  const [redirectNotice, setRedirectNotice] = useState<string | null>(null);

  const [posts, setPosts] = useState<Post[]>([]);
  const [featuredPosts, setFeaturedPosts] = useState<Post[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<CategoryCount[]>([]);
  const [totalPosts, setTotalPosts] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(false);

  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);
  const [loadingMyPosts, setLoadingMyPosts] = useState(false);
  const [postsError, setPostsError] = useState('');
  const [myPostsError, setMyPostsError] = useState('');

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeTag, setActiveTag] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'featured'>('newest');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');

  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [loadingEditPost, setLoadingEditPost] = useState(false);
  const [editLoadError, setEditLoadError] = useState('');

  const journalRequestIdRef = useRef(0);
  const myPostsRequestIdRef = useRef(0);

  const navigate = useCallback((path: string, replace = false) => {
    const method = replace ? 'replaceState' : 'pushState';
    window.history[method](null, '', path);
    const parsed = parseLocation(
      window.location.pathname,
      window.location.search
    );
    setRoute(parsed);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseLocation(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Restore existing session on initial load or page refresh
  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setAuthToken(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Enforce route protection ONLY for authoring/editorial/account routes
  useEffect(() => {
    if (authChecking) return;

    if (!user && isProtectedRoute(route)) {
      const intendedPath = `${window.location.pathname}${window.location.search}`;
      setRedirectNotice('Please log in to access that workspace.');
      navigate(`/login?redirect=${encodeURIComponent(intendedPath)}`, true);
      return;
    }

    if (user && (route.type === 'login' || route.type === 'signup')) {
      const destination = route.redirectTo || '/';
      setRedirectNotice(null);
      navigate(destination, true);
    }
  }, [authChecking, user, route, navigate]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeSection = useMemo(
    () => (route.type === 'section' ? getSectionBySlug(route.slug) : undefined),
    [route]
  );

  const effectiveCategory = activeSection
    ? activeSection.category
    : activeCategory;

  const loadJournalPosts = useCallback(
    async (offset = 0, append = false) => {
      const requestId = ++journalRequestIdRef.current;
      if (append) {
        setLoadingMorePosts(true);
      } else {
        setLoadingPosts(true);
      }
      setPostsError('');
      try {
        const data = await fetchPosts({
          category: effectiveCategory,
          search: debouncedSearch,
          tag: activeTag,
          sort: sortOrder,
          limit: PAGE_SIZE,
          offset,
        });
        if (requestId !== journalRequestIdRef.current) return;
        setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
        setTotalPosts(data.total);
        setHasMorePosts(data.hasMore);
        setCategoryCounts(data.categoryCounts);
        setFeaturedPosts(data.featuredPosts || []);
      } catch (err) {
        if (requestId !== journalRequestIdRef.current) return;
        setPostsError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load articles from the server.'
        );
      } finally {
        if (requestId === journalRequestIdRef.current) {
          setLoadingPosts(false);
          setLoadingMorePosts(false);
        }
      }
    },
    [effectiveCategory, debouncedSearch, activeTag, sortOrder]
  );

  const loadMyPosts = useCallback(async () => {
    if (!user) {
      setMyPosts([]);
      setMyPostsError('');
      return;
    }
    const requestId = ++myPostsRequestIdRef.current;
    setLoadingMyPosts(true);
    setMyPostsError('');
    try {
      const data = await fetchPosts({ author: 'me', limit: 100 });
      if (requestId !== myPostsRequestIdRef.current) return;
      setMyPosts(data.posts);
    } catch (err) {
      if (requestId !== myPostsRequestIdRef.current) return;
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setAuthToken(null);
        navigate('/login?redirect=%2Fmy-posts', true);
        return;
      }
      setMyPostsError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load your articles right now.'
      );
    } finally {
      if (requestId === myPostsRequestIdRef.current) {
        setLoadingMyPosts(false);
      }
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!authChecking && (route.type === 'root' || route.type === 'section')) {
      loadJournalPosts(0, false);
    }
  }, [authChecking, route.type, loadJournalPosts]);

  useEffect(() => {
    if (user && route.type === 'my-posts') {
      loadMyPosts();
    }
  }, [user, route.type, loadMyPosts]);

  // Load post directly when refreshing on /posts/:id/edit
  useEffect(() => {
    if (!user || route.type !== 'edit') {
      setEditLoadError('');
      return;
    }

    const cached =
      (editingPost && editingPost.id === route.postId ? editingPost : null) ||
      posts.find((p) => p.id === route.postId) ||
      myPosts.find((p) => p.id === route.postId);

    const isEditor = user.role === 'editor';

    if (cached) {
      if (cached.authorId !== user.id && !isEditor) {
        setEditLoadError(
          'You do not have permission to edit an article authored by another writer.'
        );
      } else {
        setEditLoadError('');
        setEditingPost(cached);
      }
      return;
    }

    let active = true;
    setLoadingEditPost(true);
    setEditLoadError('');
    fetchPostById(route.postId)
      .then((res) => {
        if (!active) return;
        if (res.post.authorId !== user.id && !isEditor) {
          setEditLoadError(
            'You do not have permission to edit an article authored by another writer.'
          );
        } else {
          setEditingPost(res.post);
        }
      })
      .catch((err) => {
        if (!active) return;
        setEditLoadError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load article for editing.'
        );
      })
      .finally(() => {
        if (active) setLoadingEditPost(false);
      });

    return () => {
      active = false;
    };
  }, [user, route, editingPost, posts, myPosts]);

  const handleAuthenticated = (
    authenticatedUser: User,
    token: string,
    _mode: 'login' | 'signup'
  ) => {
    setAuthToken(token);
    setUser(authenticatedUser);
    setRedirectNotice(null);

    const destination =
      (route.type === 'login' || route.type === 'signup') && route.redirectTo
        ? route.redirectTo
        : '/';
    navigate(destination, true);
  };

  const handleLogOut = async () => {
    try {
      await logoutUser();
    } catch {
      // Clear client session state even if network request fails
    }
    setAuthToken(null);
    setUser(null);
    setMyPosts([]);
    setEditingPost(null);
    setRedirectNotice(null);
    if (isProtectedRoute(route)) {
      navigate('/', true);
    }
  };

  const handleNavigateHome = () => {
    setActiveCategory('All');
    setActiveTag('');
    setSearchInput('');
    setDebouncedSearch('');
    setSortOrder('newest');
    navigate('/');
  };

  const handleNavigateSection = (slug: string) => {
    setActiveTag('');
    setSearchInput('');
    setDebouncedSearch('');
    setSortOrder('newest');
    navigate(`/section/${slug}`);
  };

  const handleNavigateAuth = (mode: 'login' | 'signup', redirectOverride?: string) => {
    setRedirectNotice(null);
    const currentPath =
      redirectOverride ||
      (route.type !== 'login' && route.type !== 'signup'
        ? `${window.location.pathname}${window.location.search}`
        : '');
    const suffix =
      currentPath && currentPath !== '/'
        ? `?redirect=${encodeURIComponent(currentPath)}`
        : '';
    navigate(`/${mode}${suffix}`);
  };

  const handleNavigateMyPosts = () => {
    if (!user) {
      setRedirectNotice('Please log in to view your articles.');
      navigate('/login?redirect=%2Fmy-posts');
      return;
    }
    navigate('/my-posts');
  };

  const handleNavigateEditorial = () => {
    if (!user) {
      setRedirectNotice('Please log in to access the editorial desk.');
      navigate('/login?redirect=%2Feditorial');
      return;
    }
    navigate('/editorial');
  };

  const handleNavigateCreate = () => {
    if (!user) {
      setRedirectNotice('Please log in to write a new article.');
      navigate('/login?redirect=%2Fwrite');
      return;
    }
    setEditingPost(null);
    navigate('/write');
  };

  const handleOpenPost = (postId: number) => {
    navigate(`/posts/${postId}`);
  };

  const handleEditPost = (post: Post) => {
    if (!user) {
      navigate(
        `/login?redirect=${encodeURIComponent(`/posts/${post.id}/edit`)}`
      );
      return;
    }
    if (user.id !== post.authorId && user.role !== 'editor') {
      return;
    }
    setEditingPost(post);
    navigate(`/posts/${post.id}/edit`);
  };

  const handlePostSaved = (savedPost: Post) => {
    setEditingPost(null);
    navigate(`/posts/${savedPost.id}`);
    loadJournalPosts(0, false);
    if (user) {
      loadMyPosts();
    }
  };

  const handlePostUpdatedInPlace = (updated: Post) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setFeaturedPosts((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    setMyPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handlePostDeleted = (deletedId: number) => {
    setPosts((prev) => prev.filter((p) => p.id !== deletedId));
    setFeaturedPosts((prev) => prev.filter((p) => p.id !== deletedId));
    setMyPosts((prev) => prev.filter((p) => p.id !== deletedId));
    setTotalPosts((prev) => Math.max(0, prev - 1));
    if (route.type === 'post' && route.postId === deletedId) {
      navigate('/');
    }
  };

  const handleTagClick = (tag: string) => {
    setActiveTag(tag);
    if (route.type !== 'section') {
      setActiveCategory('All');
      navigate('/');
    }
  };

  const handleUserUpdated = (updatedUser: User) => {
    setUser(updatedUser);
    setPosts((prev) =>
      prev.map((p) =>
        p.authorId === updatedUser.id
          ? { ...p, authorAvatarUrl: updatedUser.avatarUrl }
          : p
      )
    );
    setMyPosts((prev) =>
      prev.map((p) =>
        p.authorId === updatedUser.id
          ? { ...p, authorAvatarUrl: updatedUser.avatarUrl }
          : p
      )
    );
  };

  const clearAllFilters = () => {
    setActiveCategory('All');
    setActiveTag('');
    setSearchInput('');
    setDebouncedSearch('');
    setSortOrder('newest');
  };

  const categoryCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of categoryCounts) {
      map.set(item.category, item.count);
    }
    return map;
  }, [categoryCounts]);

  const totalLibraryCount = useMemo(
    () => categoryCounts.reduce((acc, item) => acc + item.count, 0),
    [categoryCounts]
  );

  const isHomepageFiltered =
    activeCategory !== 'All' ||
    Boolean(activeTag) ||
    Boolean(debouncedSearch) ||
    sortOrder !== 'newest';

  const heroStory = useMemo(() => {
    if (isHomepageFiltered) return null;
    if (featuredPosts.length > 0) return featuredPosts[0];
    if (posts.length > 0) return posts[0];
    return null;
  }, [isHomepageFiltered, featuredPosts, posts]);

  const curatedSecondaryFeatured = useMemo(() => {
    if (isHomepageFiltered) return [];
    return featuredPosts
      .filter((p) => !heroStory || p.id !== heroStory.id)
      .slice(0, 3);
  }, [isHomepageFiltered, featuredPosts, heroStory]);

  const headerView: AppView = useMemo(() => {
    if (route.type === 'section') return { name: 'section', slug: route.slug };
    if (route.type === 'post') return { name: 'post', postId: route.postId };
    if (route.type === 'create') return { name: 'create' };
    if (route.type === 'edit') return { name: 'edit', postId: route.postId };
    if (route.type === 'my-posts') return { name: 'my-posts' };
    if (route.type === 'editorial') return { name: 'editorial' };
    return { name: 'home' };
  }, [route]);

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FEFCE8] text-stone-600 px-4">
        <div className="text-center space-y-2">
          <p className="font-display text-2xl font-semibold text-stone-900">
            Folio &amp; Ink
          </p>
          <p className="text-xs tracking-wide uppercase text-stone-500">
            Loading magazine edition...
          </p>
        </div>
      </div>
    );
  }

  // Dedicated Auth Views
  if (route.type === 'login' || route.type === 'signup') {
    const currentRedirect = route.redirectTo
      ? `?redirect=${encodeURIComponent(route.redirectTo)}`
      : '';
    return (
      <AuthPage
        mode={route.type}
        redirectNotice={redirectNotice}
        onSwitchMode={(nextMode) => {
          setRedirectNotice(null);
          navigate(`/${nextMode}${currentRedirect}`);
        }}
        onBackToLanding={() => {
          setRedirectNotice(null);
          navigate('/');
        }}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const heroSection = heroStory ? getSectionByCategory(heroStory.category) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#FEFCE8] text-stone-900">
      <Header
        user={user}
        view={headerView}
        onNavigateHome={handleNavigateHome}
        onNavigateSection={handleNavigateSection}
        onNavigateMyPosts={handleNavigateMyPosts}
        onNavigateEditorial={handleNavigateEditorial}
        onNavigateCreate={handleNavigateCreate}
        onNavigateAuth={(mode) => handleNavigateAuth(mode)}
        onUserUpdated={handleUserUpdated}
        onLogOut={handleLogOut}
      />

      <main className="flex-1">
        {route.type === 'post' ? (
          <PostDetail
            key={route.postId}
            postId={route.postId}
            user={user}
            onBack={() => navigate('/')}
            onOpenSection={handleNavigateSection}
            onOpenPost={handleOpenPost}
            onEditPost={handleEditPost}
            onPostDeleted={handlePostDeleted}
            onPostUpdated={handlePostUpdatedInPlace}
            onTagClick={handleTagClick}
            onOpenAuth={(mode) =>
              handleNavigateAuth(mode, `/posts/${route.postId}`)
            }
          />
        ) : route.type === 'create' && user ? (
          <PostEditor
            key="create"
            userRole={user.role}
            onCancel={() => navigate('/')}
            onSaved={handlePostSaved}
          />
        ) : route.type === 'edit' && user ? (
          loadingEditPost ? (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4 animate-pulse">
              <div className="h-6 w-48 bg-stone-200 rounded" />
              <div className="h-10 w-full bg-stone-200 rounded" />
              <div className="h-64 w-full bg-stone-200 rounded" />
            </div>
          ) : editLoadError || !editingPost ? (
            <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center">
              <p className="text-base text-stone-700">
                {editLoadError || 'Unable to open this article for editing.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="mt-6 px-4 py-2 text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
              >
                Back to Magazine
              </button>
            </div>
          ) : (
            <PostEditor
              key={editingPost.id}
              initialPost={editingPost}
              userRole={user.role}
              onCancel={() => navigate(`/posts/${editingPost.id}`)}
              onSaved={handlePostSaved}
            />
          )
        ) : route.type === 'my-posts' && user ? (
          <MyPostsView
            user={user}
            posts={myPosts}
            loading={loadingMyPosts}
            loadError={myPostsError}
            onRetry={loadMyPosts}
            onReadPost={handleOpenPost}
            onEditPost={handleEditPost}
            onCreatePost={handleNavigateCreate}
            onUserUpdated={handleUserUpdated}
            onPostDeleted={handlePostDeleted}
          />
        ) : route.type === 'editorial' && user ? (
          user.role === 'editor' ? (
            <EditorialDeskView
              user={user}
              onReadPost={handleOpenPost}
              onEditPost={handleEditPost}
              onCreatePost={handleNavigateCreate}
              onPostMutated={() => loadJournalPosts(0, false)}
            />
          ) : (
            <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
              <p className="text-xs uppercase tracking-widest text-stone-500">
                Editorial Access Required
              </p>
              <h1 className="font-display text-3xl font-semibold text-stone-950">
                Managing Editor Desk
              </h1>
              <p className="text-sm text-stone-600">
                This curation workspace is reserved for designated managing
                editors. You can manage your own published work under My
                Articles.
              </p>
              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleNavigateMyPosts}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
                >
                  Open My Articles
                </button>
                <button
                  type="button"
                  onClick={handleNavigateHome}
                  className="px-4 py-2 text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
                >
                  Return to Magazine
                </button>
              </div>
            </div>
          )
        ) : route.type === 'section' && activeSection ? (
          <SectionPage
            section={activeSection}
            posts={posts}
            total={totalPosts}
            hasMore={hasMorePosts}
            loading={loadingPosts}
            loadingMore={loadingMorePosts}
            error={postsError}
            searchInput={searchInput}
            sortOrder={sortOrder}
            activeTag={activeTag}
            onSearchChange={setSearchInput}
            onSortChange={setSortOrder}
            onClearTag={() => setActiveTag('')}
            onClearAll={clearAllFilters}
            onLoadMore={() => loadJournalPosts(posts.length, true)}
            onRetry={() => loadJournalPosts(0, false)}
            onOpenPost={handleOpenPost}
            onOpenSection={handleNavigateSection}
            onTagClick={handleTagClick}
            onBackHome={handleNavigateHome}
          />
        ) : (
          /* Main Editorial Magazine Homepage */
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            {/* Lead Featured Story */}
            {!isHomepageFiltered && !loadingPosts && heroStory ? (
              <section
                aria-labelledby="featured-story-heading"
                className="pb-12 border-b border-stone-200"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-between py-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest font-medium text-[#1B4332]">
                        <span>Featured Story</span>
                        <span aria-hidden="true">·</span>
                        {heroSection ? (
                          <button
                            type="button"
                            onClick={() => handleNavigateSection(heroSection.slug)}
                            className="hover:underline underline-offset-4"
                          >
                            {heroStory.category}
                          </button>
                        ) : (
                          <span>{heroStory.category}</span>
                        )}
                      </div>

                      <h1
                        id="featured-story-heading"
                        className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-stone-950 leading-[1.14] [text-wrap:balance]"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenPost(heroStory.id)}
                          className="text-left hover:text-[#1B4332] transition-colors"
                        >
                          {heroStory.title}
                        </button>
                      </h1>

                      <p className="mt-4 text-base sm:text-lg leading-relaxed text-stone-600 max-w-xl">
                        {heroStory.subtitle || heroStory.excerpt}
                      </p>
                    </div>

                    <div className="mt-8 pt-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-stone-500">
                        <UserAvatar
                          name={heroStory.authorName}
                          avatarUrl={heroStory.authorAvatarUrl}
                          size="xs"
                          decorative
                          loading="eager"
                        />
                        <span className="font-semibold text-stone-900">
                          {heroStory.authorName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {formatShortEditorialDate(heroStory.createdAt)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {heroStory.readMinutes} min read
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenPost(heroStory.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
                      >
                        Read Story
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <button
                      type="button"
                      onClick={() => handleOpenPost(heroStory.id)}
                      className="block w-full h-full text-left group"
                      aria-label={`Read featured story: ${heroStory.title}`}
                    >
                      <EditorialImage
                        src={heroStory.coverImage}
                        alt={
                          heroStory.coverAlt ||
                          `Cover photograph for ${heroStory.title}`
                        }
                        title={heroStory.title}
                        loading="eager"
                        aspectClassName="aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[340px]"
                        className="rounded-xl border border-stone-200 group-hover:opacity-95 transition-opacity"
                      />
                    </button>
                  </div>
                </div>
              </section>
            ) : !isHomepageFiltered && loadingPosts ? (
              <section className="pb-12 border-b border-stone-200 animate-pulse">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-6 space-y-4">
                    <div className="h-3 w-36 bg-stone-200 rounded" />
                    <div className="h-10 w-5/6 bg-stone-200 rounded" />
                    <div className="h-5 w-full bg-stone-200 rounded" />
                    <div className="h-5 w-3/4 bg-stone-200 rounded" />
                  </div>
                  <div className="lg:col-span-6 aspect-[16/9] bg-stone-200 rounded-xl" />
                </div>
              </section>
            ) : null}

            {/* Curated Featured Picks */}
            {!isHomepageFiltered &&
            !loadingPosts &&
            curatedSecondaryFeatured.length > 0 ? (
              <section
                aria-labelledby="editors-picks-heading"
                className="py-10 border-b border-stone-200"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-stone-500">
                      Curated Reading
                    </p>
                    <h2
                      id="editors-picks-heading"
                      className="mt-1 font-display text-2xl font-semibold text-stone-950"
                    >
                      Editors&rsquo; Picks
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSortOrder('featured')}
                    className="text-xs sm:text-sm font-medium text-[#1B4332] hover:underline underline-offset-4"
                  >
                    Sort archive by featured
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {curatedSecondaryFeatured.map((post) => (
                    <ArticleCard
                      key={post.id}
                      post={post}
                      onOpenPost={handleOpenPost}
                      onOpenSection={handleNavigateSection}
                      onTagClick={handleTagClick}
                      loading="eager"
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {/* Six Magazine Sections Directory */}
            {!isHomepageFiltered ? (
              <section
                aria-labelledby="sections-directory-heading"
                className="py-10 border-b border-stone-200"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-stone-500">
                      Departments
                    </p>
                    <h2
                      id="sections-directory-heading"
                      className="mt-1 font-display text-2xl font-semibold text-stone-950"
                    >
                      Browse by Section
                    </h2>
                  </div>
                  {totalLibraryCount > 0 ? (
                    <span className="text-xs font-mono-tabular text-stone-500">
                      {totalLibraryCount} original articles across 6 sections
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {SECTION_META.map((section) => {
                    const count = categoryCountMap.get(section.category) ?? 0;
                    return (
                      <button
                        key={section.slug}
                        type="button"
                        onClick={() => handleNavigateSection(section.slug)}
                        className="group text-left bg-white border border-stone-200 rounded-xl p-3.5 hover:border-[#1B4332]/50 transition-colors flex items-center gap-4"
                      >
                        <div className="w-20 shrink-0">
                          <EditorialImage
                            src={section.coverImage}
                            alt=""
                            loading="lazy"
                            aspectClassName="aspect-[4/3]"
                            className="rounded-lg border border-stone-200"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-display text-lg font-semibold text-stone-950 group-hover:text-[#1B4332] transition-colors">
                              {section.title}
                            </h3>
                            <span className="text-xs font-mono-tabular text-stone-500 shrink-0">
                              {count}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-stone-600 line-clamp-2">
                            {section.tagline}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Archive Filter Tabs, Sort & Search Toolbar */}
            <section
              aria-label="Filter, sort, and search articles"
              className="py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200"
            >
              <div
                role="tablist"
                aria-label="Filter by category"
                className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
              >
                {(['All', ...POST_CATEGORIES] as const).map((cat) => {
                  const selected = activeCategory === cat;
                  const count =
                    cat === 'All'
                      ? totalLibraryCount
                      : categoryCountMap.get(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-stone-900 text-white'
                          : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
                      }`}
                    >
                      {cat}
                      {typeof count === 'number' && count > 0 ? (
                        <span
                          className={`ml-1.5 text-[11px] font-mono-tabular ${
                            selected ? 'text-stone-300' : 'text-stone-400'
                          }`}
                        >
                          {count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setSortOrder('newest')}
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
                    onClick={() => setSortOrder('featured')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      sortOrder === 'featured'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-700 hover:text-stone-950'
                    }`}
                  >
                    Featured
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search
                    className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search title, topic, author..."
                    aria-label="Search articles by title, topic, or author"
                    className="w-full pl-9 pr-9 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
                  />
                  {searchInput ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setDebouncedSearch('');
                      }}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-stone-400 hover:text-stone-700"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Active Tag / Filter Indicator */}
            {activeTag ? (
              <div className="pt-6 flex items-center justify-between gap-4 text-sm text-stone-600">
                <p>
                  Showing articles tagged{' '}
                  <strong className="font-semibold text-stone-950">
                    #{activeTag}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTag('')}
                  className="text-xs font-medium text-[#1B4332] hover:underline underline-offset-4"
                >
                  Clear topic filter
                </button>
              </div>
            ) : null}

            {/* Error State */}
            {postsError ? (
              <div
                role="alert"
                className="mt-8 bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <p className="text-sm text-red-800">{postsError}</p>
                <button
                  type="button"
                  onClick={() => loadJournalPosts(0, false)}
                  className="px-4 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {/* Recent & Full Archive Grid */}
            <section aria-label="Magazine archive" className="pt-8">
              <div className="flex items-baseline justify-between gap-4 mb-6">
                <h2 className="font-display text-2xl font-semibold text-stone-950">
                  {activeCategory === 'All'
                    ? sortOrder === 'featured'
                      ? 'Featured & Curated Archive'
                      : 'Recent Articles'
                    : activeCategory}
                </h2>
                {totalPosts > 0 ? (
                  <span className="text-xs font-mono-tabular text-stone-500">
                    Showing {posts.length} of {totalPosts}
                  </span>
                ) : null}
              </div>

              {loadingPosts ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-pulse">
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <div key={item} className="space-y-3">
                      <div className="aspect-[4/3] bg-stone-200 rounded-xl" />
                      <div className="h-3 w-32 bg-stone-200 rounded" />
                      <div className="h-6 w-5/6 bg-stone-200 rounded" />
                      <div className="h-4 w-full bg-stone-200 rounded" />
                    </div>
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="py-14 text-center bg-white border border-stone-200 rounded-xl px-6 space-y-4">
                  <EmptyStateIllustration />
                  <h3 className="font-display text-2xl font-semibold text-stone-900">
                    No articles match your current selection
                  </h3>
                  <p className="text-sm text-stone-600 max-w-md mx-auto">
                    Try another section, clear your search query, or browse the
                    full library.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors"
                    >
                      Reset Filters
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                    {posts.map((post) => (
                      <ArticleCard
                        key={post.id}
                        post={post}
                        onOpenPost={handleOpenPost}
                        onOpenSection={handleNavigateSection}
                        onTagClick={handleTagClick}
                        loading="lazy"
                      />
                    ))}
                  </div>

                  {/* Pagination / Load More */}
                  <div className="mt-12 pt-8 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-xs font-mono-tabular text-stone-500">
                      Showing {posts.length} of {totalPosts} published articles
                    </p>
                    {hasMorePosts ? (
                      <button
                        type="button"
                        disabled={loadingMorePosts}
                        onClick={() => loadJournalPosts(posts.length, true)}
                        className="px-6 py-2.5 text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 disabled:opacity-60 transition-colors"
                      >
                        {loadingMorePosts ? 'Loading more...' : 'Load more'}
                      </button>
                    ) : null}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </main>

      <footer className="mt-16 border-t border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 text-xs text-stone-500">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-lg font-semibold text-stone-900">
                Folio &amp; Ink
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Independent magazine of essays, architecture, print, field
                notes, technology, and culture.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={handleNavigateCreate}
                    className="hover:text-stone-900 transition-colors"
                  >
                    Write Article
                  </button>
                  <button
                    type="button"
                    onClick={handleNavigateMyPosts}
                    className="hover:text-stone-900 transition-colors"
                  >
                    My Articles
                  </button>
                  {user.role === 'editor' ? (
                    <button
                      type="button"
                      onClick={handleNavigateEditorial}
                      className="hover:text-[#1B4332] transition-colors"
                    >
                      Editorial Desk
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleLogOut}
                    className="hover:text-red-700 transition-colors"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleNavigateAuth('login')}
                    className="hover:text-stone-900 transition-colors"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateAuth('signup')}
                    className="font-medium text-[#1B4332] hover:underline underline-offset-4"
                  >
                    Sign up to contribute
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-stone-200 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button
              type="button"
              onClick={handleNavigateHome}
              className="hover:text-stone-900 transition-colors"
            >
              All Stories
            </button>
            {SECTION_META.map((section) => (
              <button
                key={section.slug}
                type="button"
                onClick={() => handleNavigateSection(section.slug)}
                className="hover:text-stone-900 transition-colors"
              >
                {section.title}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
