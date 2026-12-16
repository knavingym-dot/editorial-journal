import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ApiError, deletePost } from '../api/client';
import type { Post, User } from '../types';
import { formatShortEditorialDate } from './ArticleCard';
import { AvatarDialog } from './AvatarDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialImage } from './EditorialImage';
import { EmptyStateIllustration } from './EmptyStateIllustration';
import { UserAvatar } from './UserAvatar';

interface MyPostsViewProps {
  user: User;
  posts: Post[];
  loading: boolean;
  loadError?: string;
  onRetry?: () => void;
  onReadPost: (postId: number) => void;
  onEditPost: (post: Post) => void;
  onCreatePost: () => void;
  onUserUpdated: (user: User) => void;
  onPostDeleted: (postId: number) => void;
}

export function MyPostsView({
  user,
  posts,
  loading,
  loadError = '',
  onRetry,
  onReadPost,
  onEditPost,
  onCreatePost,
  onUserUpdated,
  onPostDeleted,
}: MyPostsViewProps) {
  const [postPendingDelete, setPostPendingDelete] = useState<Post | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);

  const handleConfirmDelete = async () => {
    if (!postPendingDelete) return;
    setDeleting(true);
    setError('');
    try {
      await deletePost(postPendingDelete.id);
      const deletedId = postPendingDelete.id;
      setPostPendingDelete(null);
      onPostDeleted(deletedId);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to delete this article right now.'
      );
      setPostPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-8 border-b border-stone-200">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={() => setAvatarDialogOpen(true)}
            aria-label="Update your profile avatar"
            className="rounded-full hover:ring-2 hover:ring-[#1B4332]/30 transition-shadow shrink-0"
          >
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              size="lg"
              loading="eager"
            />
          </button>
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500">
              {user.role === 'editor' ? 'Editor Contributions' : 'Author Desk'}
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-950">
              {user.name}&rsquo;s Articles
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-stone-600">
              <span>
                Edit, revise, or remove articles you have published on Folio
                &amp; Ink.
              </span>
              <button
                type="button"
                onClick={() => setAvatarDialogOpen(true)}
                className="text-xs font-medium text-[#1B4332] hover:underline underline-offset-4"
              >
                Update avatar
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onCreatePost}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Write Article
        </button>
      </header>

      {error || loadError ? (
        <div
          role="alert"
          className="mt-6 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span>{error || loadError}</span>
          {loadError && onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors self-start sm:self-auto"
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-8 space-y-4 animate-pulse">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="p-6 bg-white border border-stone-200 rounded-xl space-y-3"
            >
              <div className="h-5 w-2/3 bg-stone-200 rounded" />
              <div className="h-4 w-full bg-stone-200 rounded" />
            </div>
          ))}
        </div>
      ) : loadError ? null : posts.length === 0 ? (
        <div className="mt-10 bg-white border border-stone-200 rounded-xl p-10 text-center space-y-4">
          <EmptyStateIllustration />
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            You haven&rsquo;t published any articles yet
          </h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Draft an essay, field note, architectural critique, or cultural
            portrait to share with readers.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onCreatePost}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Write your first article
            </button>
          </div>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-stone-200 border-b border-stone-200">
          {posts.map((post) => (
            <li
              key={post.id}
              className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => onReadPost(post.id)}
                  className="hidden sm:block w-28 shrink-0"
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
                        <span className="uppercase tracking-wider font-medium text-stone-800">
                          Featured
                        </span>
                      </>
                    ) : null}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {formatShortEditorialDate(post.createdAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {post.commentCount}{' '}
                      {post.commentCount === 1 ? 'comment' : 'comments'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onReadPost(post.id)}
                    className="mt-1.5 text-left font-display text-xl font-semibold text-stone-950 hover:text-[#1B4332] transition-colors block"
                  >
                    {post.title}
                  </button>
                  <p className="mt-1 text-sm text-stone-600 line-clamp-2">
                    {post.subtitle || post.excerpt}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditPost(post)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPostPendingDelete(post)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(postPendingDelete)}
        title="Delete this article?"
        description={
          postPendingDelete
            ? `Permanently delete "${postPendingDelete.title}" and all associated comments?`
            : ''
        }
        confirmLabel="Delete Article"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPostPendingDelete(null)}
      />

      <AvatarDialog
        open={avatarDialogOpen}
        user={user}
        onClose={() => setAvatarDialogOpen(false)}
        onUpdated={onUserUpdated}
      />
    </section>
  );
}
