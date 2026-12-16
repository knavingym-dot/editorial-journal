export const ALLOWED_CATEGORIES = [
  'Essays',
  'Architecture',
  'Design & Print',
  'Field Notes',
  'Technology',
  'Culture',
] as const;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

function stripUnsafeControlChars(value: string, preserveNewlines: boolean): string {
  // Remove NUL and C0 control characters except tab/newline when preserving multiline prose
  let cleaned = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code === 0 || code === 127) {
      continue;
    }
    if (code < 32) {
      if (preserveNewlines && (code === 10 || code === 13 || code === 9)) {
        cleaned += value[i];
      }
      continue;
    }
    cleaned += value[i];
  }
  return cleaned;
}

export function sanitizeSingleLine(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return stripUnsafeControlChars(value, false).replace(/\s+/g, ' ').trim();
}

export function sanitizeMultiline(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return stripUnsafeControlChars(value, true)
    .replace(/\r\n/g, '\n')
    .trim();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRegisterInput(payload: unknown): ValidationResult<{
  name: string;
  email: string;
  password: string;
  bio: string;
  avatarUrl: string;
}> {
  const body = (payload && typeof payload === 'object' ? payload : {}) as Record<
    string,
    unknown
  >;

  const name = sanitizeSingleLine(body.name);
  const email = sanitizeSingleLine(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const hasConfirm = Object.prototype.hasOwnProperty.call(body, 'confirmPassword');
  const confirmPassword =
    typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
  const bio = sanitizeSingleLine(body.bio);
  const rawAvatar = sanitizeSingleLine(body.avatarUrl);
  const avatarUrl = rawAvatar ? sanitizeImageUrl(rawAvatar) : '';

  const fieldErrors: Record<string, string> = {};

  if (name.length < 2) {
    fieldErrors.name = 'Name must be at least 2 characters long.';
  } else if (name.length > 80) {
    fieldErrors.name = 'Name must be 80 characters or fewer.';
  }

  if (!email || !EMAIL_PATTERN.test(email) || email.length > 160) {
    fieldErrors.email = 'Please enter a valid email address.';
  }

  if (password.length < 8) {
    fieldErrors.password = 'Password must be at least 8 characters long.';
  } else if (password.length > 128) {
    fieldErrors.password = 'Password must be 128 characters or fewer.';
  }

  if (hasConfirm && confirmPassword !== password) {
    fieldErrors.confirmPassword = 'Passwords do not match.';
  }

  if (bio.length > 240) {
    fieldErrors.bio = 'Bio must be 240 characters or fewer.';
  }

  if (rawAvatar && !avatarUrl) {
    fieldErrors.avatarUrl = 'Avatar URL must use http:// or https://.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage = Object.values(fieldErrors)[0];
    return { ok: false, error: firstMessage, fieldErrors };
  }

  return { ok: true, data: { name, email, password, bio, avatarUrl } };
}

export function validateLoginInput(payload: unknown): ValidationResult<{
  email: string;
  password: string;
}> {
  const body = (payload && typeof payload === 'object' ? payload : {}) as Record<
    string,
    unknown
  >;

  const email = sanitizeSingleLine(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const fieldErrors: Record<string, string> = {};

  if (!email || !EMAIL_PATTERN.test(email)) {
    fieldErrors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    fieldErrors.password = 'Please enter your password.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage = Object.values(fieldErrors)[0];
    return { ok: false, error: firstMessage, fieldErrors };
  }

  return { ok: true, data: { email, password } };
}

function normalizeTags(rawTags: unknown): string[] {
  const items: string[] = Array.isArray(rawTags)
    ? rawTags.map((t) => sanitizeSingleLine(t))
    : typeof rawTags === 'string'
      ? rawTags.split(',').map((t) => sanitizeSingleLine(t))
      : [];

  const unique = new Set<string>();
  for (const item of items) {
    const clean = item.replace(/^#+/, '').toLowerCase();
    if (clean.length >= 2 && clean.length <= 30) {
      unique.add(clean);
    }
    if (unique.size >= 6) {
      break;
    }
  }
  return Array.from(unique);
}

export function sanitizeImageUrl(rawUrl: unknown): string {
  const candidate = sanitizeSingleLine(rawUrl);
  if (!candidate) {
    return '';
  }
  if (
    (candidate.startsWith('/src/assets/images/') ||
      candidate.startsWith('/api/avatars/')) &&
    !candidate.includes('..')
  ) {
    return candidate;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function parseAvatarImageData(dataUrl: unknown): {
  ok: true;
  buffer: Buffer;
  ext: 'png' | 'jpg' | 'webp';
} | {
  ok: false;
  error: string;
} {
  if (typeof dataUrl !== 'string') {
    return { ok: false, error: 'Invalid image payload.' };
  }
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    return {
      ok: false,
      error: 'Please upload a valid PNG, JPEG, or WebP image file.',
    };
  }

  const buffer = Buffer.from(match[2], 'base64');
  const maxBytes = 1024 * 1024;
  if (buffer.length < 16 || buffer.length > maxBytes) {
    return {
      ok: false,
      error: 'Uploaded avatar image must be under 1 MB.',
    };
  }

  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (isPng) return { ok: true, buffer, ext: 'png' };
  if (isJpg) return { ok: true, buffer, ext: 'jpg' };
  if (isWebp) return { ok: true, buffer, ext: 'webp' };

  return {
    ok: false,
    error: 'The uploaded file does not appear to be a valid PNG, JPEG, or WebP image.',
  };
}

function deriveExcerpt(body: string, explicitExcerpt: string): string {
  if (explicitExcerpt) {
    return explicitExcerpt.slice(0, 280);
  }
  const plain = body
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= 200) {
    return plain;
  }
  return `${plain.slice(0, 197).trimEnd()}...`;
}

export function validatePostInput(payload: unknown): ValidationResult<{
  title: string;
  subtitle: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
  coverImage: string;
  coverAlt: string;
  coverCaption: string;
  coverCredit: string;
  isFeatured: boolean;
}> {
  const raw = (payload && typeof payload === 'object' ? payload : {}) as Record<
    string,
    unknown
  >;

  const title = sanitizeSingleLine(raw.title);
  const subtitle = sanitizeSingleLine(raw.subtitle);
  const body = sanitizeMultiline(raw.body);
  const rawCategory = sanitizeSingleLine(raw.category);
  const explicitExcerpt = sanitizeSingleLine(raw.excerpt);
  const tags = normalizeTags(raw.tags);
  const rawCover = sanitizeSingleLine(raw.coverImage);
  const coverImage = rawCover ? sanitizeImageUrl(rawCover) : '';
  const coverAlt = sanitizeSingleLine(raw.coverAlt);
  const coverCaption = sanitizeSingleLine(raw.coverCaption);
  const coverCredit = sanitizeSingleLine(raw.coverCredit);
  const isFeatured = Boolean(raw.isFeatured);

  const fieldErrors: Record<string, string> = {};

  if (rawCover && !coverImage) {
    fieldErrors.coverImage =
      'Cover image URL must begin with http:// or https://.';
  }

  if (title.length < 4) {
    fieldErrors.title = 'Title must be at least 4 characters long.';
  } else if (title.length > 160) {
    fieldErrors.title = 'Title must be 160 characters or fewer.';
  }

  if (subtitle.length > 220) {
    fieldErrors.subtitle = 'Subtitle must be 220 characters or fewer.';
  }

  if (body.length < 20) {
    fieldErrors.body = 'Post content must be at least 20 characters long.';
  } else if (body.length > 40000) {
    fieldErrors.body = 'Post content must be 40,000 characters or fewer.';
  }

  const matchedCategory = ALLOWED_CATEGORIES.find(
    (cat) => cat.toLowerCase() === rawCategory.toLowerCase()
  );
  if (rawCategory && !matchedCategory) {
    fieldErrors.category = 'Please choose a valid magazine section.';
  }
  const category = matchedCategory || 'Essays';

  if (explicitExcerpt.length > 280) {
    fieldErrors.excerpt = 'Summary must be 280 characters or fewer.';
  }

  if (coverAlt.length > 240) {
    fieldErrors.coverAlt = 'Image alt text must be 240 characters or fewer.';
  }

  if (coverCaption.length > 240) {
    fieldErrors.coverCaption = 'Image caption must be 240 characters or fewer.';
  }

  if (coverCredit.length > 120) {
    fieldErrors.coverCredit = 'Image credit must be 120 characters or fewer.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage = Object.values(fieldErrors)[0];
    return { ok: false, error: firstMessage, fieldErrors };
  }

  const effectiveExcerpt = explicitExcerpt || subtitle;

  return {
    ok: true,
    data: {
      title,
      subtitle,
      excerpt: deriveExcerpt(body, effectiveExcerpt),
      body,
      category,
      tags,
      coverImage,
      coverAlt,
      coverCaption,
      coverCredit,
      isFeatured,
    },
  };
}

export function validateCommentInput(payload: unknown): ValidationResult<{
  body: string;
}> {
  const raw = (payload && typeof payload === 'object' ? payload : {}) as Record<
    string,
    unknown
  >;

  const body = sanitizeMultiline(raw.body);
  const fieldErrors: Record<string, string> = {};

  if (body.length < 2) {
    fieldErrors.body = 'Comment cannot be empty (minimum 2 characters).';
  } else if (body.length > 2000) {
    fieldErrors.body = 'Comment must be 2,000 characters or fewer.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: fieldErrors.body,
      fieldErrors,
    };
  }

  return { ok: true, data: { body } };
}
