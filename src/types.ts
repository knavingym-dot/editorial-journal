export type UserRole = 'author' | 'editor';

export interface User {
  id: number;
  name: string;
  email: string;
  bio: string;
  avatarUrl: string;
  role: UserRole;
  createdAt: string;
}

export interface Post {
  id: number;
  authorId: number;
  authorName: string;
  authorBio: string;
  authorAvatarUrl: string;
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
  commentCount: number;
  readMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: number;
  postId: number;
  authorId: number;
  authorName: string;
  authorAvatarUrl: string;
  isPostAuthor: boolean;
  body: string;
  createdAt: string;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: User;
}

export interface PostsResponse {
  posts: Post[];
  total: number;
  hasMore: boolean;
  limit: number;
  offset: number;
  categories: string[];
  categoryCounts: CategoryCount[];
  featuredPosts: Post[];
}

export interface PostDetailResponse {
  post: Post;
  comments: Comment[];
  relatedPosts: Post[];
}

export const EDITORIAL_IMAGES = {
  brandLogo: '/src/assets/images/folio_ink_logo_1797499166093.jpg',
  landingHero: '/src/assets/images/editorial_architecture_light_1797420119059.jpg',
  authDesk: '/src/assets/images/auth_editorial_desk_1797423080998.jpg',
  emptyState: '/src/assets/images/empty_state_folio_1797423078397.jpg',
} as const;

export const CURATED_COVERS: Array<{ label: string; url: string }> = [
  {
    label: 'Daylight Reading Hall',
    url: '/src/assets/images/editorial_architecture_light_1797420119059.jpg',
  },
  {
    label: 'Brick & Limestone Courtyard',
    url: '/src/assets/images/editorial_architecture_courtyard_1797428022627.jpg',
  },
  {
    label: 'Letterpress Type & Proofs',
    url: '/src/assets/images/editorial_analog_type_1797420119624.jpg',
  },
  {
    label: 'Bookbinding & Cloth Spines',
    url: '/src/assets/images/editorial_print_bookbinding_1797428023962.jpg',
  },
  {
    label: 'Coastal Weather Observatory',
    url: '/src/assets/images/editorial_coastal_observatory_1797420119139.jpg',
  },
  {
    label: 'Botanical Field Archive',
    url: '/src/assets/images/editorial_botanical_archive_1797420119709.jpg',
  },
  {
    label: 'Open Desk & Manuscripts',
    url: '/src/assets/images/auth_editorial_desk_1797423080998.jpg',
  },
  {
    label: 'Analog Hardware Workbench',
    url: '/src/assets/images/editorial_technology_computing_1797428021073.jpg',
  },
  {
    label: 'Civic Server Vault',
    url: '/src/assets/images/editorial_technology_server_1797428023433.jpg',
  },
  {
    label: 'Repertory Cinema Hall',
    url: '/src/assets/images/editorial_culture_cinema_1797428023484.jpg',
  },
  {
    label: 'Kiln & Stoneware Studio',
    url: '/src/assets/images/editorial_culture_ceramics_1797428022271.jpg',
  },
];

export const POST_CATEGORIES = [
  'Essays',
  'Architecture',
  'Design & Print',
  'Field Notes',
  'Technology',
  'Culture',
] as const;

export type MagazineCategory = (typeof POST_CATEGORIES)[number];

export interface SectionDefinition {
  slug: string;
  category: MagazineCategory;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  coverImage: string;
}

export const SECTION_META: SectionDefinition[] = [
  {
    slug: 'essays',
    category: 'Essays',
    title: 'Essays',
    shortTitle: 'Essays',
    tagline: 'Arguments, long-form criticism, and slow reflection',
    description:
      'Extended prose on memory, civic reading habits, personal archives, and the deliberate pace of unhurried thought.',
    coverImage: '/src/assets/images/auth_editorial_desk_1797423080998.jpg',
  },
  {
    slug: 'architecture',
    category: 'Architecture',
    title: 'Architecture',
    shortTitle: 'Architecture',
    tagline: 'Public rooms, daylight, masonry, and adaptive reuse',
    description:
      'Criticism and structural profiles examining civic libraries, quiet courtyards, timber engineering, and durable urban form.',
    coverImage: '/src/assets/images/editorial_architecture_light_1797420119059.jpg',
  },
  {
    slug: 'design-and-print',
    category: 'Design & Print',
    title: 'Design & Print',
    shortTitle: 'Design & Print',
    tagline: 'Typography, bookbinding, paper grain, and layout grids',
    description:
      'Dispatches from letterpress stones, bookbinders, and typographers exploring measure, margins, and tactile craft.',
    coverImage: '/src/assets/images/editorial_analog_type_1797420119624.jpg',
  },
  {
    slug: 'field-notes',
    category: 'Field Notes',
    title: 'Field Notes',
    shortTitle: 'Field Notes',
    tagline: 'Observatories, watersheds, botany, and slow infrastructure',
    description:
      'On-location notebooks from coastal weather stations, botanical herbaria, dry-stone trails, and municipal waterworks.',
    coverImage: '/src/assets/images/editorial_coastal_observatory_1797420119139.jpg',
  },
  {
    slug: 'technology',
    category: 'Technology',
    title: 'Technology',
    shortTitle: 'Technology',
    tagline: 'Resilient systems, local-first tools, and humane computing',
    description:
      'Reporting on repairable hardware, plain-text longevity, independent web protocols, and software built to endure.',
    coverImage: '/src/assets/images/editorial_technology_computing_1797428021073.jpg',
  },
  {
    slug: 'culture',
    category: 'Culture',
    title: 'Culture',
    shortTitle: 'Culture',
    tagline: 'Repertory cinema, stoneware studios, music archives, and craft',
    description:
      'Portraits of independent projectionists, ceramicists, independent radio producers, and neighborhood cultural institutions.',
    coverImage: '/src/assets/images/editorial_culture_cinema_1797428023484.jpg',
  },
];

export function getSectionBySlug(slug: string): SectionDefinition | undefined {
  return SECTION_META.find((section) => section.slug === slug);
}

export function getSectionByCategory(
  category: string
): SectionDefinition | undefined {
  return SECTION_META.find(
    (section) => section.category.toLowerCase() === category.toLowerCase()
  );
}
