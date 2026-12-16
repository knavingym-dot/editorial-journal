import { getSectionByCategory } from '../types';
import type { Post } from '../types';
import { EditorialImage } from './EditorialImage';
import { UserAvatar } from './UserAvatar';

interface ArticleCardProps {
  post: Post;
  onOpenPost: (postId: number) => void;
  onOpenSection: (slug: string) => void;
  onTagClick?: (tag: string) => void;
  loading?: 'eager' | 'lazy';
}

export function formatShortEditorialDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ArticleCard({
  post,
  onOpenPost,
  onOpenSection,
  onTagClick,
  loading = 'lazy',
}: ArticleCardProps) {
  const section = getSectionByCategory(post.category);
  const deck = post.subtitle || post.excerpt;

  return (
    <article className="flex flex-col justify-between group">
      <div>
        <button
          type="button"
          onClick={() => onOpenPost(post.id)}
          className="block w-full text-left"
          aria-label={`Read article: ${post.title}`}
        >
          <EditorialImage
            src={post.coverImage}
            alt={
              post.coverAlt ||
              (post.coverImage ? `Cover photograph for ${post.title}` : '')
            }
            title={post.title}
            loading={loading}
            aspectClassName="aspect-[4/3]"
            className="rounded-xl border border-stone-200 group-hover:opacity-95 transition-opacity"
          />
        </button>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-stone-500">
          {section ? (
            <button
              type="button"
              onClick={() => onOpenSection(section.slug)}
              className="uppercase tracking-wider font-medium text-[#1B4332] hover:underline underline-offset-4"
            >
              {post.category}
            </button>
          ) : (
            <span className="uppercase tracking-wider font-medium text-[#1B4332]">
              {post.category}
            </span>
          )}
          {post.isFeatured ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="uppercase tracking-wider font-medium text-stone-700">
                Featured
              </span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {formatShortEditorialDate(post.createdAt)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{post.readMinutes} min read</span>
        </div>

        <h3 className="mt-2 font-display text-xl sm:text-[1.35rem] font-semibold text-stone-950 leading-snug [text-wrap:balance]">
          <button
            type="button"
            onClick={() => onOpenPost(post.id)}
            className="text-left group-hover:text-[#1B4332] transition-colors"
          >
            {post.title}
          </button>
        </h3>

        {deck ? (
          <p className="mt-2 text-sm leading-relaxed text-stone-600 line-clamp-3">
            {deck}
          </p>
        ) : null}
      </div>

      <div className="mt-4 pt-4 border-t border-stone-200/90 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
        <div className="flex items-center gap-2">
          <UserAvatar
            name={post.authorName}
            avatarUrl={post.authorAvatarUrl}
            size="xs"
            decorative
            loading="lazy"
          />
          <span className="font-medium text-stone-800">{post.authorName}</span>
        </div>

        <div className="flex items-center gap-2">
          {onTagClick &&
            post.tags.slice(0, 2).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(tag)}
                className="hover:text-[#1B4332] transition-colors"
              >
                #{tag}
              </button>
            ))}
          {onTagClick && post.tags.length > 0 ? (
            <span aria-hidden="true">·</span>
          ) : null}
          <span className="font-mono-tabular">
            {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
          </span>
        </div>
      </div>
    </article>
  );
}
