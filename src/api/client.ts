import type {
  AuthResponse,
  Comment,
  Post,
  PostDetailResponse,
  PostsResponse,
  User,
} from '../types';

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  const response = await fetch(path, {
    ...options,
    credentials: 'include',
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let payload: Record<string, unknown> = {};

  if (contentType.includes('application/json')) {
    payload = (await response.json()) as Record<string, unknown>;
  }

  if (!response.ok) {
    const message =
      typeof payload.error === 'string'
        ? payload.error
        : `Request failed with status ${response.status}.`;
    const fieldErrors =
      payload.fieldErrors && typeof payload.fieldErrors === 'object'
        ? (payload.fieldErrors as Record<string, string>)
        : {};
    throw new ApiError(message, response.status, fieldErrors);
  }

  return payload as T;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  bio?: string;
  avatarUrl?: string;
  avatarImageData?: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateUserAvatar(input: {
  avatarUrl?: string;
  avatarImageData?: string;
}): Promise<{ user: User }> {
  return requestJson<{ user: User }>('/api/auth/avatar', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function logoutUser(): Promise<void> {
  await requestJson<{ message: string }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function fetchCurrentUser(): Promise<{ user: User }> {
  return requestJson<{ user: User }>('/api/auth/me');
}

export async function fetchPosts(params?: {
  search?: string;
  category?: string;
  tag?: string;
  author?: 'me';
  sort?: 'newest' | 'featured';
  featured?: boolean;
  limit?: number;
  offset?: number;
}): Promise<PostsResponse> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.category && params.category !== 'All') {
    query.set('category', params.category);
  }
  if (params?.tag) query.set('tag', params.tag);
  if (params?.author) query.set('author', params.author);
  if (params?.sort) query.set('sort', params.sort);
  if (params?.featured) query.set('featured', 'true');
  if (typeof params?.limit === 'number') {
    query.set('limit', String(params.limit));
  }
  if (typeof params?.offset === 'number') {
    query.set('offset', String(params.offset));
  }

  const qs = query.toString();
  return requestJson<PostsResponse>(`/api/posts${qs ? `?${qs}` : ''}`);
}

export async function fetchPostById(
  postId: number
): Promise<PostDetailResponse> {
  return requestJson<PostDetailResponse>(`/api/posts/${postId}`);
}

export async function createPost(input: {
  title: string;
  subtitle?: string;
  excerpt?: string;
  body: string;
  category: string;
  tags: string[];
  coverImage?: string;
  coverAlt?: string;
  coverCaption?: string;
  coverCredit?: string;
  isFeatured?: boolean;
}): Promise<{ post: Post }> {
  return requestJson('/api/posts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updatePost(
  postId: number,
  input: {
    title: string;
    subtitle?: string;
    excerpt?: string;
    body: string;
    category: string;
    tags: string[];
    coverImage?: string;
    coverAlt?: string;
    coverCaption?: string;
    coverCredit?: string;
    isFeatured?: boolean;
  }
): Promise<{ post: Post }> {
  return requestJson(`/api/posts/${postId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function togglePostFeatured(
  postId: number,
  isFeatured: boolean
): Promise<{ post: Post }> {
  return requestJson(`/api/posts/${postId}/featured`, {
    method: 'PATCH',
    body: JSON.stringify({ isFeatured }),
  });
}

export async function deletePost(postId: number): Promise<{ id: number }> {
  return requestJson(`/api/posts/${postId}`, {
    method: 'DELETE',
  });
}

export async function createComment(
  postId: number,
  body: string
): Promise<{ comment: Comment }> {
  return requestJson(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

export async function deleteComment(commentId: number): Promise<{ id: number }> {
  return requestJson(`/api/comments/${commentId}`, {
    method: 'DELETE',
  });
}
