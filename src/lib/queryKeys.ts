export const queryKeys = {
  workspace: {
    all: ['workspace'] as const,
    personal: (userId: string) => ['workspace', 'personal', userId] as const,
  },
  projects: {
    all: (workspaceId: string) => ['projects', workspaceId] as const,
    detail: (workspaceId: string, projectId: string) =>
      ['projects', workspaceId, projectId] as const,
  },
  tasks: {
    all: (workspaceId: string) => ['tasks', workspaceId] as const,
  },
  subtasks: {
    all: (workspaceId: string) => ['subtasks', workspaceId] as const,
  },
  notes: {
    all: (workspaceId: string) => ['notes', workspaceId] as const,
  },
  noteLinks: {
    all: (workspaceId: string) => ['noteLinks', workspaceId] as const,
  },
  activity: {
    all: (workspaceId: string) => ['activity', workspaceId] as const,
  },
} as const;
