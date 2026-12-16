export interface SeedContributor {
  name: string;
  email: string;
  bio: string;
  avatarUrl: string;
  role: 'author' | 'editor';
  createdAt: string;
}

export interface SeedArticle {
  title: string;
  subtitle: string;
  category:
    | 'Essays'
    | 'Architecture'
    | 'Design & Print'
    | 'Field Notes'
    | 'Technology'
    | 'Culture';
  tags: string[];
  authorEmail: string;
  coverImage: string;
  coverAlt: string;
  coverCaption: string;
  coverCredit: string;
  isFeatured: boolean;
  createdAt: string;
  body: string;
}

export const SEED_CONTRIBUTORS: SeedContributor[] = [
  {
    name: 'Clara Vance',
    email: 'clara@folioandink.org',
    bio: 'Managing editor and architectural critic writing on daylight, civic libraries, and quiet public rooms.',
    avatarUrl: '/src/assets/images/avatar_clara_vance_1797423079463.jpg',
    role: 'editor',
    createdAt: '2025-01-10T09:00:00.000Z',
  },
  {
    name: 'Julian Mercer',
    email: 'julian@folioandink.org',
    bio: 'Book designer and print historian exploring letterpress grids, paper grain, and durable typography.',
    avatarUrl: '/src/assets/images/avatar_julian_mercer_1797423078943.jpg',
    role: 'author',
    createdAt: '2025-01-12T14:30:00.000Z',
  },
  {
    name: 'Sora Takahashi',
    email: 'sora@folioandink.org',
    bio: 'Field researcher documenting coastal weather stations, archival botany, and slow infrastructure.',
    avatarUrl: '/src/assets/images/avatar_sora_takahashi_1797423080834.jpg',
    role: 'author',
    createdAt: '2025-01-15T11:15:00.000Z',
  },
  {
    name: 'Mateo Alvarez',
    email: 'mateo@folioandink.org',
    bio: 'Systems engineer and essayist focused on maintainable software, local-first tools, and radio telemetry.',
    avatarUrl: '',
    role: 'author',
    createdAt: '2025-02-02T10:00:00.000Z',
  },
  {
    name: 'Nadine Okafor',
    email: 'nadine@folioandink.org',
    bio: 'Cultural critic covering repertory cinema, independent record archives, and neighborhood arts spaces.',
    avatarUrl: '',
    role: 'author',
    createdAt: '2025-02-14T16:20:00.000Z',
  },
  {
    name: 'Henrik Lindqvist',
    email: 'henrik@folioandink.org',
    bio: 'Urban planner and architectural photographer examining adaptive reuse, masonry, and transit halls.',
    avatarUrl: '',
    role: 'author',
    createdAt: '2025-03-01T08:45:00.000Z',
  },
  {
    name: 'Priya Ramanathan',
    email: 'priya@folioandink.org',
    bio: 'Hardware historian and computational designer writing about open silicon, acoustic rooms, and craft.',
    avatarUrl: '',
    role: 'author',
    createdAt: '2025-03-19T13:10:00.000Z',
  },
  {
    name: 'Arthur Pendelton',
    email: 'arthur@folioandink.org',
    bio: 'Essayist and former archival librarian writing on commonplace books, memory, and civic reading habits.',
    avatarUrl: '',
    role: 'author',
    createdAt: '2025-04-04T09:30:00.000Z',
  },
  {
    name: 'Mei-Ling Zhou',
    email: 'meiling@folioandink.org',
    bio: 'Curator of craft and material culture investigating stoneware kilns, paper mills, and textile guilds.',
    avatarUrl: '',
    role: 'author',
    createdAt: '2025-04-22T15:05:00.000Z',
  },
  {
    name: 'Samuel Adeyemi',
    email: 'samuel@folioandink.org',
    bio: 'Field cartographer and climate historian reporting on river watersheds, bridges, and rural observatories.',
    avatarUrl: '',
    role: 'author',
    createdAt: '2025-05-08T11:50:00.000Z',
  },
];
