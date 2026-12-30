export type NavSection = 'main' | 'account';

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
  children?: NavItem[];
}

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/overview',
    iconName: 'LayoutDashboard',
    section: 'main',
    description: 'Active projects, deadlines, and recent activity',
  },
  {
    id: 'projects',
    label: 'Projects',
    path: '/projects',
    iconName: 'FolderKanban',
    section: 'main',
    description: 'Personal and collaborative workspaces',
    children: [
      {
        id: 'personal-projects',
        label: 'Personal Projects',
        path: '/projects?tab=personal',
        iconName: 'FolderKanban',
        section: 'main',
        description: 'Your solo projects and milestones',
      },
      {
        id: 'collab-projects',
        label: 'Collab Projects',
        path: '/projects?tab=collab',
        iconName: 'Users',
        section: 'main',
        description: 'Shared team projects and workspaces',
      },
    ],
  },
  {
    id: 'tasks',
    label: 'Tasks',
    path: '/tasks',
    iconName: 'CheckSquare',
    section: 'main',
    description: 'Kanban board, task list, and priorities',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    path: '/calendar',
    iconName: 'Calendar',
    section: 'main',
    description: 'Schedule of upcoming deadlines',
  },
  {
    id: 'notes',
    label: 'Notes & Resources',
    path: '/notes',
    iconName: 'FileText',
    section: 'main',
    description: 'Notes, specs, and reference links',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    iconName: 'Settings',
    section: 'account',
    description: 'Profile, preferences, and integrations',
  },
];

export const SECONDARY_SEARCH_ITEMS: NavItem[] = [
  {
    id: 'github',
    label: 'GitHub',
    path: '/github',
    iconName: 'GitBranch',
    section: 'account',
    description: 'Connected repositories and activity',
  },
  {
    id: 'profile',
    label: 'Profile',
    path: '/profile',
    iconName: 'User',
    section: 'account',
    description: 'Your account summary and stats',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    iconName: 'BarChart3',
    section: 'main',
    description: 'Progress and weekly task breakdown',
  },
];

export function flattenNavItems(items: NavItem[]): NavItem[] {
  const flat: NavItem[] = [];
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      flat.push(...item.children);
    } else {
      flat.push(item);
    }
  }
  return flat;
}
