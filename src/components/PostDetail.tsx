import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkCheck, BookmarkPlus, Pencil, Trash2 } from 'lucide-react';
import {
  ApiError,
  createComment,
  deleteComment,
  deletePost,
  fetchPostById,
  togglePostFeatured,
} from '../api/client';
import { getSectionByCategory } from '../types';
import type { Comment, Post, User } from '../types';
import { ArticleCard } from './ArticleCard';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialImage } from './EditorialImage';
import { EmptyStateIllustration } from './EmptyStateIllustration';
import { UserAvatar } from './UserAvatar';

interface PostDetailProps {
  postId: number;
  user: User | null;
  onBack: () => void;
  onOpenSection: (slug: string) => void;
  onOpenPost: (postId: number) => void;
  onEditPost: (post: Post) => void;
  onPostDeleted: (postId: number) => void;
  onPostUpdated?: (post: Post) => void;
  onTagClick: (tag: string) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

function formatEditorialDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatCommentDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function renderProseBlocks(body: string) {
  const blocks = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  let renderedFirstParagraph = false;

  return blocks.map((block, index) => {
    if (block.startsWith('## ')) {
      return (
        <h2
          key={index}
          className="font-display text-2xl sm:text-[1.65rem] font-semibold text-stone-900 mt-10 mb-4 leading-snug"
        >
          {block.slice(3).trim()}
        </h2>
      );
    }

    if (block.startsWith('# ')) {
      return (
        <h2
          key={index}
          className="font-display text-2xl sm:text-[1.75rem] font-semibold text-stone-900 mt-10 mb-4 leading-snug"
        >
          {block.slice(2).trim()}
        </h2>
      );
    }

    if (block.startsWith('> ')) {
      const quoteText = block
        .split('\n')
        .map((line) => line.replace(/^>\s?/, '').trim())
        .join(' ');
      return (
        <blockquote
          key={index}
          className="my-8 py-6 border-y border-stone-200 font-display italic text-xl sm:text-2xl text-stone-800 leading-relaxed text-center px-4"
        >
          {quoteText}
        </blockquote>
      );
    }

    const lines = block.split('\n').map((l) => l.trim());
    const isOrderedList = lines.every((l) => /^\d+\.\s+/.test(l));
    if (isOrderedList) {
      return (
        <ol
          key={index}
          className="my-6 pl-6 list-decimal space-y-2.5 text-base sm:text-[17px] leading-[1.75] text-stone-800"
        >
          {lines.map((line, liIdx) => (
            <li key={liIdx}>{line.replace(/^\d+\.\s+/, '')}</li>
          ))}
        </ol>
      );
    }

    const isUnorderedList = lines.every((l) => /^[-*]\s+/.test(l));
    if (isUnorderedList) {
      return (
        <ul
          key={index}
          className="my-6 pl-6 list-disc space-y-2.5 text-base sm:text-[17px] leading-[1.75] text-stone-800"
        >
          {lines.map((line, liIdx) => (
            <li key={liIdx}>{line.replace(/^[-*]\s+/, '')}</li>
          ))}
        </ul>
      );
    }

    const applyDropCap = !renderedFirstParagraph;
    renderedFirstParagraph = true;

    return (
      <p
        key={index}
        className={`my-5 text-base sm:text-[17px] leading-[1.8] text-stone-800 ${
          applyDropCap ? 'editorial-drop-cap' : ''
        }`}
      >
        {block}
      </p>
    );
  });
}

export function PostDetail({
  postId,
  user,
  onBack,
  onOpenSection,
  onOpenPost,
  onEditPost,
  onPostDeleted,
  onPostUpdated,
  onTagClick,
  onOpenAuth,
}: PostDetailProps) {
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [togglingFeatured, setTogglingFeatured] = useState(false);

  const [commentPendingDelete, setCommentPendingDelete] =
    useState<Comment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchPostById(postId)
      .then((data) => {
        if (!active) return;
        setPost(data.post);
        setComments(data.comments);
        setRelatedPosts(data.relatedPosts || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load this article right now.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [postId]);

  const handleToggleFeatured = async () => {
    if (!post || user?.role !== 'editor') return;
    setTogglingFeatured(true);
    try {
      const { post: updated } = await togglePostFeatured(
        post.id,
        !post.isFeatured
      );
      setPost(updated);
      onPostUpdated?.(updated);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to update featured curation.'
      );
    } finally {
      setTogglingFeatured(false);
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!post) return;
    setDeletingPost(true);
    try {
      await deletePost(post.id);
      setConfirmDeletePost(false);
      onPostDeleted(post.id);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to delete this article. Please try again.'
      );
      setConfirmDeletePost(false);
    } finally {
      setDeletingPost(false);
    }
  };

  const handleCreateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post) return;

    const trimmed = commentBody.trim();
    if (trimmed.length < 2) {
      setCommentError('Please write at least 2 characters before posting.');
      return;
    }
    if (trimmed.length > 2000) {
      setCommentError('Comments must be 2,000 characters or fewer.');
      return;
    }

    setCommentError('');
    setSubmittingComment(true);
    try {
      const { comment } = await createComment(post.id, trimmed);
      setComments((prev) => [...prev, comment]);
      setCommentBody('');
    } catch (err) {
      setCommentError(
        err instanceof ApiError
          ? err.message
          : 'Unable to submit your comment. Please try again.'
      );
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleConfirmDeleteComment = async () => {
    if (!commentPendingDelete) return;
    setDeletingComment(true);
    try {
      await deleteComment(commentPendingDelete.id);
      setComments((prev) =>
        prev.filter((c) => c.id !== commentPendingDelete.id)
      );
      setCommentPendingDelete(null);
    } catch (err) {
      setCommentError(
        err instanceof ApiError ? err.message : 'Unable to delete comment.'
      );
      setCommentPendingDelete(null);
    } finally {
      setDeletingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6 animate-pulse">
        <div className="h-4 w-32 bg-stone-200 rounded" />
        <div className="h-10 w-5/6 bg-stone-200 rounded" />
        <div className="h-5 w-1/2 bg-stone-200 rounded" />
        <div className="aspect-[16/9] w-full bg-stone-200 rounded-xl" />
        <div className="space-y-3 pt-4">
          <div className="h-4 w-full bg-stone-200 rounded" />
          <div className="h-4 w-11/12 bg-stone-200 rounded" />
          <div className="h-4 w-4/5 bg-stone-200 rounded" />
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-base text-stone-700">
          {error || 'This article could not be found.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Magazine
        </button>
      </div>
    );
  }

  const isEditor = user?.role === 'editor';
  const isOwner = Boolean(user && user.id === post.authorId);
  const canManagePost = isOwner || isEditor;
  const section = getSectionByCategory(post.category);
  const deck = post.subtitle || post.excerpt;
  const wasEdited =
    post.updatedAt &&
    new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() >
      60_000;

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Magazine
        </button>

        {canManagePost ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {isEditor ? (
              <button
                type="button"
                disabled={togglingFeatured}
                onClick={handleToggleFeatured}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  post.isFeatured
                    ? 'text-[#1B4332] bg-[#FEF9C3]/80 border-[#1B4332]/40 hover:bg-[#FEF9C3]'
                    : 'text-stone-800 bg-white border-stone-300 hover:bg-stone-50'
                }`}
              >
                {post.isFeatured ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Featured Story
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    Feature Story
                  </>
                )}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onEditPost(post)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Edit Article
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeletePost(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete
            </button>
          </div>
        ) : null}
      </div>

      {/* Article Header */}
      <header className="max-w-2xl mx-auto pt-8 sm:pt-10">
        <div className="flex flex-wrap items-center gap-2 text-xs tracking-wide text-stone-500">
          {section ? (
            <button
              type="button"
              onClick={() => onOpenSection(section.slug)}
              className="uppercase tracking-widest font-medium text-[#1B4332] hover:underline underline-offset-4"
            >
              {post.category}
            </button>
          ) : (
            <span className="uppercase tracking-widest font-medium text-[#1B4332]">
              {post.category}
            </span>
          )}
          {post.isFeatured ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="uppercase tracking-widest font-medium text-stone-700">
                Featured
              </span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {formatEditorialDate(post.createdAt)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{post.readMinutes} min read</span>
          {wasEdited ? (
            <>
              <span aria-hidden="true">·</span>
              <span>Updated {formatEditorialDate(post.updatedAt)}</span>
            </>
          ) : null}
        </div>

        <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-stone-950 leading-[1.16] [text-wrap:balance]">
          {post.title}
        </h1>

        {deck ? (
          <p className="mt-4 text-lg leading-relaxed text-stone-600">{deck}</p>
        ) : null}

        <div className="mt-6 pt-5 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <UserAvatar
              name={post.authorName}
              avatarUrl={post.authorAvatarUrl}
              size="md"
              loading="eager"
            />
            <div>
              <p className="text-sm font-semibold text-stone-900">
                By {post.authorName}
              </p>
              {post.authorBio ? (
                <p className="text-xs text-stone-500 mt-0.5 max-w-lg">
                  {post.authorBio}
                </p>
              ) : null}
            </div>
          </div>
          {post.tags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              {post.tags.map((tag, idx) => (
                <span key={tag} className="inline-flex items-center gap-2">
                  {idx > 0 ? <span aria-hidden="true">·</span> : null}
                  <button
                    type="button"
                    onClick={() => onTagClick(tag)}
                    className="hover:text-[#1B4332] underline-offset-4 hover:underline transition-colors"
                  >
                    #{tag}
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      {/* Lead Photograph + Caption & Credit */}
      <figure className="mt-8 sm:mt-10 max-w-4xl mx-auto">
        <EditorialImage
          src={post.coverImage}
          alt={
            post.coverAlt ||
            (post.coverImage ? `Cover photograph for ${post.title}` : '')
          }
          title={post.title}
          loading="eager"
          aspectClassName="aspect-[16/9]"
          className="rounded-xl border border-stone-200"
        />
        {post.coverImage && (post.coverCaption || post.coverCredit) ? (
          <figcaption className="mt-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs text-stone-500">
            <span className="italic">{post.coverCaption}</span>
            {post.coverCredit ? (
              <span className="font-mono-tabular text-[11px] text-stone-500 shrink-0">
                Credit: {post.coverCredit}
              </span>
            ) : null}
          </figcaption>
        ) : post.coverImage ? (
          <figcaption className="mt-2.5 text-xs italic text-stone-500 text-center">
            {post.category} — {post.title}
          </figcaption>
        ) : null}
      </figure>

      {/* Long-form Prose */}
      <div className="max-w-2xl mx-auto mt-8 sm:mt-10 pb-12 border-b border-stone-200">
        {renderProseBlocks(post.body)}
      </div>

      {/* Related Stories */}
      {relatedPosts.length > 0 ? (
        <section
          aria-labelledby="related-stories-heading"
          className="pt-12 pb-12 border-b border-stone-200"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-500">
                Continue Reading
              </p>
              <h2
                id="related-stories-heading"
                className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-stone-950"
              >
                Related Stories
              </h2>
            </div>
            {section ? (
              <button
                type="button"
                onClick={() => onOpenSection(section.slug)}
                className="text-xs sm:text-sm font-medium text-[#1B4332] hover:underline underline-offset-4"
              >
                Explore all {section.title}
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {relatedPosts.map((related) => (
              <ArticleCard
                key={related.id}
                post={related}
                onOpenPost={onOpenPost}
                onOpenSection={onOpenSection}
                onTagClick={onTagClick}
                loading="lazy"
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Comments Section */}
      <section
        aria-labelledby="comments-heading"
        className="max-w-2xl mx-auto pt-10"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="comments-heading"
            className="font-display text-2xl font-semibold text-stone-900"
          >
            Reader Discussion
          </h2>
          <span className="text-xs font-mono-tabular text-stone-500">
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </span>
        </div>

        {/* Add Comment Form */}
        <div className="mt-6">
          {user ? (
            <form
              onSubmit={handleCreateComment}
              className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5"
              noValidate
            >
              <div className="flex items-center gap-2.5 mb-2.5">
                <UserAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  size="xs"
                  decorative
                />
                <label
                  htmlFor="comment-textarea"
                  className="block text-xs font-medium text-stone-700"
                >
                  Commenting as{' '}
                  <strong className="text-stone-900">{user.name}</strong>
                </label>
              </div>
              <textarea
                id="comment-textarea"
                rows={3}
                value={commentBody}
                onChange={(e) => {
                  setCommentBody(e.target.value);
                  if (commentError) setCommentError('');
                }}
                placeholder="Share a thoughtful response or question for the author..."
                maxLength={2000}
                className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-[#FEFCE8] border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none resize-y"
              />
              {commentError ? (
                <p role="alert" className="mt-2 text-xs text-red-700">
                  {commentError}
                </p>
              ) : null}
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs font-mono-tabular text-stone-400">
                  {commentBody.length} / 2000
                </span>
                <button
                  type="submit"
                  disabled={submittingComment}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {submittingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-stone-900">
                  Join the discussion
                </p>
                <p className="text-xs text-stone-600 mt-0.5">
                  Log in or sign up to post a comment on this story.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-3.5 py-2 text-xs sm:text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
                >
                  Sign up
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Comments List */}
        {comments.length === 0 ? (
          <div className="mt-8 py-10 text-center border-t border-stone-200 space-y-4">
            <EmptyStateIllustration />
            <p className="text-sm text-stone-600">
              No comments yet. Be the first reader to respond.
            </p>
          </div>
        ) : (
          <ul className="mt-8 divide-y divide-stone-200 border-t border-stone-200">
            {comments.map((comment) => {
              const isOwnComment = Boolean(user && user.id === comment.authorId);
              const canModerate = Boolean(
                user && !isOwnComment && (user.id === post.authorId || isEditor)
              );
              const canDelete = isOwnComment || canModerate;

              return (
                <li key={comment.id} className="py-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-2.5 text-xs text-stone-500">
                      <UserAvatar
                        name={comment.authorName}
                        avatarUrl={comment.authorAvatarUrl}
                        size="sm"
                        loading="lazy"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-stone-900">
                          {comment.authorName}
                        </span>
                        {comment.isPostAuthor ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#1B4332] font-medium">
                              Author
                            </span>
                          </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {formatCommentDate(comment.createdAt)}
                        </span>
                      </div>
                    </div>

                    {canDelete ? (
                      <button
                        type="button"
                        onClick={() => setCommentPendingDelete(comment)}
                        className="text-xs font-medium text-stone-500 hover:text-red-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        {canModerate ? 'Remove' : 'Delete'}
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-2.5 pl-10 text-sm leading-relaxed text-stone-800 whitespace-pre-line">
                    {comment.body}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmDeletePost}
        title="Delete this article?"
        description="This will permanently remove the article and all of its reader comments. This action cannot be undone."
        confirmLabel="Delete Article"
        loading={deletingPost}
        onConfirm={handleConfirmDeletePost}
        onCancel={() => setConfirmDeletePost(false)}
      />

      <ConfirmDialog
        open={Boolean(commentPendingDelete)}
        title="Remove comment?"
        description={
          commentPendingDelete &&
          user &&
          commentPendingDelete.authorId !== user.id
            ? `Remove this comment by ${commentPendingDelete.authorName}?`
            : 'Permanently delete your comment from this discussion?'
        }
        confirmLabel="Delete Comment"
        loading={deletingComment}
        onConfirm={handleConfirmDeleteComment}
        onCancel={() => setCommentPendingDelete(null)}
      />
    </article>
  );
}
