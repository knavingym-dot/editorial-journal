import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SECTION_META } from '../types';
import type { User } from '../types';
import { AvatarDialog } from './AvatarDialog';
import { UserAvatar } from './UserAvatar';

export type AppView =
  | { name: 'home' }
  | { name: 'section'; slug: string }
  | { name: 'post'; postId: number }
  | { name: 'create' }
  | { name: 'edit'; postId: number }
  | { name: 'my-posts' }
  | { name: 'editorial' };

interface HeaderProps {
  user: User | null;
  view: AppView;
  onNavigateHome: () => void;
  onNavigateSection: (slug: string) => void;
  onNavigateMyPosts: () => void;
  onNavigateEditorial: () => void;
  onNavigateCreate: () => void;
  onNavigateAuth: (mode: 'login' | 'signup') => void;
  onUserUpdated: (user: User) => void;
  onLogOut: () => void;
}

export function Header({
  user,
  view,
  onNavigateHome,
  onNavigateSection,
  onNavigateMyPosts,
  onNavigateEditorial,
  onNavigateCreate,
  onNavigateAuth,
  onUserUpdated,
  onLogOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);

  const handleLinkClick = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#FEFCE8]/95 backdrop-blur-sm border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => handleLinkClick(onNavigateHome)}
            className="font-display text-2xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity text-left"
          >
            Folio &amp; Ink
          </button>

          {/* Zone 2: Clean single-line section links */}
          <nav
            aria-label="Magazine sections"
            className="hidden lg:flex items-center gap-5 text-[13px] font-medium text-stone-600"
          >
            {SECTION_META.map((section) => {
              const isActive =
                view.name === 'section' && view.slug === section.slug;
              return (
                <button
                  key={section.slug}
                  type="button"
                  onClick={() => onNavigateSection(section.slug)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-stone-950 border-[#1B4332]'
                      : 'border-transparent hover:text-stone-900 hover:border-stone-300'
                  }`}
                >
                  {section.shortTitle}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button + auth or mobile trigger */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onNavigateCreate}
                className="hidden sm:inline-flex items-center px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
              >
                Write Article
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="px-3 py-1.5 text-sm font-medium text-stone-700 hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('signup')}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign up
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden p-2 text-stone-700 hover:text-stone-950 rounded-lg border border-stone-200 bg-white"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Sub-bar: Account utility when signed in, or quiet magazine ledger for readers */}
        {user ? (
          <div className="hidden sm:block border-t border-stone-200/80 bg-[#FEF9C3]/70">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAvatarDialogOpen(true)}
                  aria-label="Update profile avatar"
                  className="rounded-full hover:ring-2 hover:ring-[#1B4332]/30 transition-shadow shrink-0"
                >
                  <UserAvatar
                    name={user.name}
                    avatarUrl={user.avatarUrl}
                    size="xs"
                    decorative
                    loading="eager"
                  />
                </button>
                <span>
                  Signed in as{' '}
                  <strong className="font-semibold text-stone-900">
                    {user.name}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-stone-400">
                  ·
                </span>
                <span className="uppercase tracking-wider font-medium text-[#1B4332]">
                  {user.role === 'editor' ? 'Managing Editor' : 'Contributor'}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={onNavigateMyPosts}
                  className={`font-medium transition-colors whitespace-nowrap ${
                    view.name === 'my-posts'
                      ? 'text-[#1B4332] underline underline-offset-4'
                      : 'text-stone-700 hover:text-stone-950 underline underline-offset-4 decoration-stone-300 hover:decoration-stone-600'
                  }`}
                >
                  My Articles
                </button>
                {user.role === 'editor' ? (
                  <>
                    <span aria-hidden="true" className="text-stone-300">
                      /
                    </span>
                    <button
                      type="button"
                      onClick={onNavigateEditorial}
                      className={`font-medium transition-colors whitespace-nowrap ${
                        view.name === 'editorial'
                          ? 'text-[#1B4332] underline underline-offset-4'
                          : 'text-stone-700 hover:text-stone-950 underline underline-offset-4 decoration-stone-300 hover:decoration-stone-600'
                      }`}
                    >
                      Editorial Desk
                    </button>
                  </>
                ) : null}
                <span aria-hidden="true" className="text-stone-300">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => setAvatarDialogOpen(true)}
                  className="font-medium text-stone-700 hover:text-stone-950 underline underline-offset-4 decoration-stone-300 hover:decoration-stone-600 transition-colors whitespace-nowrap"
                >
                  Avatar
                </button>
                <span aria-hidden="true" className="text-stone-300">
                  /
                </span>
                <button
                  type="button"
                  onClick={onLogOut}
                  className="font-medium text-stone-700 hover:text-red-700 transition-colors whitespace-nowrap"
                >
                  Log out
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen ? (
          <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-3 max-h-[80vh] overflow-y-auto">
            <p className="px-3 text-[11px] uppercase tracking-widest text-stone-400">
              Sections
            </p>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => handleLinkClick(onNavigateHome)}
                className="text-left px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 rounded-lg"
              >
                All Stories
              </button>
              {SECTION_META.map((section) => (
                <button
                  key={section.slug}
                  type="button"
                  onClick={() =>
                    handleLinkClick(() => onNavigateSection(section.slug))
                  }
                  className="text-left px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 rounded-lg"
                >
                  {section.title}
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-stone-200 flex flex-col space-y-1.5">
              {user ? (
                <>
                  <div className="px-3 py-1.5 text-xs text-stone-600 flex items-center gap-2">
                    <UserAvatar
                      name={user.name}
                      avatarUrl={user.avatarUrl}
                      size="xs"
                      decorative
                    />
                    <span>
                      {user.name} ({user.role === 'editor' ? 'Editor' : 'Author'})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(onNavigateMyPosts)}
                    className="text-left px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 rounded-lg"
                  >
                    My Articles
                  </button>
                  {user.role === 'editor' ? (
                    <button
                      type="button"
                      onClick={() => handleLinkClick(onNavigateEditorial)}
                      className="text-left px-3 py-2 text-sm font-medium text-[#1B4332] hover:bg-stone-50 rounded-lg"
                    >
                      Editorial Desk
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      handleLinkClick(() => setAvatarDialogOpen(true))
                    }
                    className="text-left px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 rounded-lg"
                  >
                    Update Avatar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(onNavigateCreate)}
                    className="text-left px-3 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg"
                  >
                    Write Article
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(onLogOut)}
                    className="text-left px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      handleLinkClick(() => onNavigateAuth('login'))
                    }
                    className="text-left px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50 rounded-lg border border-stone-200"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleLinkClick(() => onNavigateAuth('signup'))
                    }
                    className="text-left px-3 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg"
                  >
                    Sign up to Publish
                  </button>
                </>
              )}
            </div>
          </div>
        ) : null}
      </header>

      {user ? (
        <AvatarDialog
          open={avatarDialogOpen}
          user={user}
          onClose={() => setAvatarDialogOpen(false)}
          onUpdated={onUserUpdated}
        />
      ) : null}
    </>
  );
}
