import type { SampleRepoPreview } from '../../types/domain';
import { SAMPLE_REPOS } from './sampleRepos';

export interface PreviewContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface PreviewGitHubActivity {
  id: string;
  type: 'commit' | 'pr' | 'branch';
  repo: string;
  title: string;
  timestamp: string;
  ref: string;
}

export interface PreviewImportableRepo extends SampleRepoPreview {
  visibility: 'public' | 'private';
  stars: number;
  branches: string[];
  suggestedCategory: string;
}

/**
 * Clearly isolated MOCK preview data for the GitHub dashboard and repository
 * import workflow. Never presented as live GitHub account data.
 */
export const MOCK_IMPORTABLE_REPOS: PreviewImportableRepo[] = [
  ...SAMPLE_REPOS.map((repo, index) => ({
    ...repo,
    visibility: (index === 1 ? 'private' : 'public') as 'public' | 'private',
    stars: index === 0 ? 18 : index === 1 ? 6 : 12,
    branches:
      index === 0
        ? ['main', 'feat/projects-split', 'fix/auth-validation']
        : index === 1
        ? ['main', 'feat/token-bucket', 'chore/benchmarks']
        : ['main', 'docs/fresh-lavender'],
    suggestedCategory:
      index === 0 ? 'Web App' : index === 1 ? 'Backend' : 'Design System',
  })),
  {
    id: 'repo-4',
    fullName: 'studio-collab/roadmap-sync',
    description: 'Shared quarterly roadmap tracker and milestone changelog generator for product squads.',
    language: 'TypeScript',
    branch: 'main',
    branches: ['main', 'release/v1.2', 'feat/team-view'],
    openIssues: 5,
    openPrs: 3,
    lastPush: '6 hours ago',
    visibility: 'private',
    stars: 9,
    suggestedCategory: 'Collaboration',
    recentCommits: [
      { sha: '71c4a9e', message: 'feat: add squad milestone summary view', timestamp: '6h ago' },
      { sha: '0d8f23b', message: 'fix: handle timezone offset in due date rollups', timestamp: '2d ago' },
    ],
  },
  {
    id: 'repo-5',
    fullName: 'salvi709/cli-notes',
    description: 'Fast terminal markdown indexer and personal study snippet organizer.',
    language: 'Rust',
    branch: 'main',
    branches: ['main', 'feat/fuzzy-search'],
    openIssues: 2,
    openPrs: 0,
    lastPush: '3 days ago',
    visibility: 'public',
    stars: 14,
    suggestedCategory: 'CLI Tool',
    recentCommits: [
      { sha: 'a2b61c4', message: 'feat: add project tag filter flag', timestamp: '3d ago' },
      { sha: '55d09e1', message: 'docs: update quickstart examples', timestamp: '1w ago' },
    ],
  },
];

export const MOCK_GITHUB_ACTIVITY: PreviewGitHubActivity[] = [
  {
    id: 'gh-act-1',
    type: 'commit',
    repo: 'salvi709/project_hub',
    title: 'feat(ui): introduce Soft Lavender design tokens',
    timestamp: '2 hours ago',
    ref: '9e2d41a',
  },
  {
    id: 'gh-act-2',
    type: 'pr',
    repo: 'studio-collab/roadmap-sync',
    title: 'Add team milestone summary card for quarterly reviews',
    timestamp: '6 hours ago',
    ref: 'PR #14',
  },
  {
    id: 'gh-act-3',
    type: 'branch',
    repo: 'salvi709/edge-gateway',
    title: 'Created branch feat/token-bucket from main',
    timestamp: 'Yesterday',
    ref: 'feat/token-bucket',
  },
  {
    id: 'gh-act-4',
    type: 'commit',
    repo: 'salvi709/cli-notes',
    title: 'feat: add project tag filter flag',
    timestamp: '3 days ago',
    ref: 'a2b61c4',
  },
  {
    id: 'gh-act-5',
    type: 'pr',
    repo: 'salvi709/lavender-ui',
    title: 'Standardize accessible contrast tokens for light theme',
    timestamp: '5 days ago',
    ref: 'PR #9',
  },
];

/**
 * Deterministic 26-week contribution calendar preview dataset so the graph renders
 * cleanly without random jitter on every re-render.
 */
export function generateMockContributionCalendar(weeks = 26): PreviewContributionDay[] {
  const days: PreviewContributionDay[] = [];
  const totalDays = weeks * 7;
  const end = new Date();
  end.setHours(12, 0, 0, 0);

  // Align end of grid to Saturday so columns represent Sun–Sat weeks cleanly.
  const dayOfWeek = end.getDay();
  const gridEnd = new Date(end);
  gridEnd.setDate(end.getDate() + (6 - dayOfWeek));

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(gridEnd);
    d.setDate(gridEnd.getDate() - i);

    const isFuture = d > end;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;

    if (isFuture) {
      days.push({ date: iso, count: 0, level: 0 });
      continue;
    }

    // Simple deterministic pseudo-pattern based on date index
    const seed = (d.getDate() * 13 + (d.getMonth() + 1) * 7 + d.getDay() * 5 + i * 3) % 19;
    let count = 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;

    if (seed > 16) {
      count = 9 + (seed % 4);
      level = 4;
    } else if (seed > 13) {
      count = 6 + (seed % 3);
      level = 3;
    } else if (seed > 9) {
      count = 3 + (seed % 3);
      level = 2;
    } else if (seed > 5) {
      count = 1 + (seed % 2);
      level = 1;
    }

    days.push({ date: iso, count, level });
  }

  return days;
}
