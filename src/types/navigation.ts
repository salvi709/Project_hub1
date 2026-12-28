export type NavSection = 'workspace' | 'resources' | 'account';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  iconName:
    | 'LayoutDashboard'
    | 'FolderKanban'
    | 'Users'
    | 'CheckSquare'
    | 'Calendar'
    | 'GitBranch'
    | 'FileText'
    | 'BarChart3'
    | 'User'
    | 'Settings';
  section: NavSection;
  description: string;
}

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/overview',
    iconName: 'LayoutDashboard',
    section: 'workspace',
    description: 'Daily focus, personal & collab summaries, and upcoming deadlines',
  },
  {
    id: 'personal-projects',
    label: 'Personal Projects',
    path: '/projects?tab=personal',
    iconName: 'FolderKanban',
    section: 'workspace',
    description: 'Solo projects, progress, milestones, and linked repositories',
  },
  {
    id: 'collab-projects',
    label: 'Collab Projects',
    path: '/projects?tab=collab',
    iconName: 'Users',
    section: 'workspace',
    description: 'Team workspaces with roles, discussions, files, and activity',
  },
  {
    id: 'tasks',
    label: 'Tasks',
    path: '/tasks',
    iconName: 'CheckSquare',
    section: 'workspace',
    description: 'Kanban board, task list, priorities, and subtasks',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    path: '/calendar',
    iconName: 'Calendar',
    section: 'workspace',
    description: 'Monthly, weekly, and daily schedule of deadlines',
  },
  {
    id: 'notes',
    label: 'Notes & Resources',
    path: '/notes',
    iconName: 'FileText',
    section: 'resources',
    description: 'Pinned notes, specifications, categories, and reference links',
  },
  {
    id: 'github',
    label: 'GitHub',
    path: '/github',
    iconName: 'GitBranch',
    section: 'resources',
    description: 'Account status, repositories, branches, and PR activity',
  },
  {
    id: 'profile',
    label: 'Profile',
    path: '/profile',
    iconName: 'User',
    section: 'account',
    description: 'User profile, project stats, activity, and integrations',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    iconName: 'Settings',
    section: 'account',
    description: 'Profile, account, integrations, notifications, and preferences',
  },
];

export const SECONDARY_SEARCH_ITEMS: NavItem[] = [
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    iconName: 'BarChart3',
    section: 'resources',
    description: 'Completion breakdown, status distribution, and weekly cadence',
  },
];
