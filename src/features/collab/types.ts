import type { PriorityLevel } from '../../types/database';
import type { WorkspaceSubtask, WorkspaceTaskStatus } from '../../types/domain';

export type CollabSection =
  | 'overview'
  | 'tasks'
  | 'members'
  | 'discussions'
  | 'files'
  | 'activity'
  | 'settings';

export type CollabRole =
  | 'owner'
  | 'admin'
  | 'project_manager'
  | 'developer'
  | 'designer'
  | 'member'
  | 'viewer';

export type CollabMemberStatus = 'online' | 'away' | 'busy' | 'offline';

export type CollabPermissionKey =
  | 'manage_workspace'
  | 'manage_members'
  | 'manage_roles'
  | 'manage_tasks'
  | 'assign_tasks'
  | 'update_assigned_tasks'
  | 'manage_files'
  | 'upload_files'
  | 'manage_discussions'
  | 'post_discussions'
  | 'view_workspace';

export interface CollabPermissionDefinition {
  key: CollabPermissionKey;
  label: string;
  description: string;
}

export const COLLAB_PERMISSIONS: CollabPermissionDefinition[] = [
  {
    key: 'manage_workspace',
    label: 'Workspace settings',
    description: 'Edit project settings, visibility, and danger zone controls',
  },
  {
    key: 'manage_members',
    label: 'Manage members',
    description: 'Add or remove collaborators inside this workspace',
  },
  {
    key: 'manage_roles',
    label: 'Manage roles',
    description: 'Promote, demote, or adjust collaborator role permissions',
  },
  {
    key: 'manage_tasks',
    label: 'Manage all tasks',
    description: 'Create, edit, prioritize, and delete any team task',
  },
  {
    key: 'assign_tasks',
    label: 'Assign & deadlines',
    description: 'Assign members and update task deadlines',
  },
  {
    key: 'update_assigned_tasks',
    label: 'Update assigned tasks',
    description: 'Move status and toggle subtasks on assigned items',
  },
  {
    key: 'manage_files',
    label: 'Manage all files',
    description: 'Organize, rename, and delete shared documents',
  },
  {
    key: 'upload_files',
    label: 'Upload files',
    description: 'Upload documents, design references, and reports',
  },
  {
    key: 'manage_discussions',
    label: 'Moderate channels',
    description: 'Create channels, pin announcements, and moderate threads',
  },
  {
    key: 'post_discussions',
    label: 'Post & react',
    description: 'Send messages, reply in threads, and add reactions',
  },
  {
    key: 'view_workspace',
    label: 'Read-only access',
    description: 'Browse overview, tasks, files, discussions, and activity',
  },
];

export const COLLAB_ROLE_ORDER: CollabRole[] = [
  'owner',
  'admin',
  'project_manager',
  'developer',
  'designer',
  'member',
  'viewer',
];

export interface CollabRoleMeta {
  label: string;
  shortLabel: string;
  description: string;
  bg: string;
  ink: string;
  border: string;
  defaultPermissions: CollabPermissionKey[];
}

export const COLLAB_ROLE_META: Record<CollabRole, CollabRoleMeta> = {
  owner: {
    label: 'Owner',
    shortLabel: 'Owner',
    description: 'Full workspace control including roles, settings, members, tasks, files, and discussions.',
    bg: 'var(--pf-bg-subtle)',
    ink: 'var(--pf-text-heading)',
    border: 'var(--pf-border-medium)',
    defaultPermissions: [
      'manage_workspace',
      'manage_members',
      'manage_roles',
      'manage_tasks',
      'assign_tasks',
      'update_assigned_tasks',
      'manage_files',
      'upload_files',
      'manage_discussions',
      'post_discussions',
      'view_workspace',
    ],
  },
  admin: {
    label: 'Admin',
    shortLabel: 'Admin',
    description: 'Manage members, tasks, files, discussions, and most workspace settings.',
    bg: 'var(--pf-bg-subtle)',
    ink: 'var(--pf-text-primary)',
    border: 'var(--pf-border-medium)',
    defaultPermissions: [
      'manage_workspace',
      'manage_members',
      'manage_roles',
      'manage_tasks',
      'assign_tasks',
      'update_assigned_tasks',
      'manage_files',
      'upload_files',
      'manage_discussions',
      'post_discussions',
      'view_workspace',
    ],
  },
  project_manager: {
    label: 'Project Manager',
    shortLabel: 'PM',
    description: 'Manage tasks, assign responsibilities, manage deadlines, and track team progress.',
    bg: 'var(--pf-bg-subtle)',
    ink: 'var(--pf-text-heading)',
    border: 'var(--pf-border-medium)',
    defaultPermissions: [
      'manage_tasks',
      'assign_tasks',
      'update_assigned_tasks',
      'upload_files',
      'manage_discussions',
      'post_discussions',
      'view_workspace',
    ],
  },
  developer: {
    label: 'Developer',
    shortLabel: 'Dev',
    description: 'Access and update assigned tasks, participate in discussions, and upload engineering files.',
    bg: 'var(--pf-bg-subtle)',
    ink: 'var(--pf-text-primary)',
    border: 'var(--pf-border-default)',
    defaultPermissions: [
      'update_assigned_tasks',
      'upload_files',
      'post_discussions',
      'view_workspace',
    ],
  },
  designer: {
    label: 'Designer',
    shortLabel: 'Design',
    description: 'Access and update assigned design tasks, share references, and join discussions.',
    bg: 'var(--pf-bg-subtle)',
    ink: 'var(--pf-text-secondary)',
    border: 'var(--pf-border-default)',
    defaultPermissions: [
      'update_assigned_tasks',
      'upload_files',
      'post_discussions',
      'view_workspace',
    ],
  },
  member: {
    label: 'Member',
    shortLabel: 'Member',
    description: 'View project tasks, update items assigned to them, and participate in discussions.',
    bg: 'var(--pf-bg-subtle)',
    ink: 'var(--pf-text-primary)',
    border: 'var(--pf-border-default)',
    defaultPermissions: ['update_assigned_tasks', 'post_discussions', 'view_workspace'],
  },
  viewer: {
    label: 'Viewer',
    shortLabel: 'Viewer',
    description: 'Read-only access to workspace progress, tasks, files, discussions, and activity.',
    bg: 'var(--pf-bg-subtle)',
    ink: 'var(--pf-text-secondary)',
    border: 'var(--pf-border-default)',
    defaultPermissions: ['view_workspace'],
  },
};

export interface CollabMember {
  id: string;
  name: string;
  email: string;
  role: CollabRole;
  status: CollabMemberStatus;
  title: string;
  joinedAt: string;
  avatarBg: string;
  avatarInk: string;
  isCurrentUser?: boolean;
}

export interface CollabTaskComment {
  id: string;
  memberId: string;
  content: string;
  createdAt: string;
}

export interface CollabTaskAttachment {
  id: string;
  name: string;
  size: string;
  kind: CollabFileKind;
  uploadedBy: string;
}

export interface CollabTaskActivity {
  id: string;
  memberId: string;
  text: string;
  timestamp: string;
}

export interface CollabTask {
  id: string;
  title: string;
  description: string;
  status: WorkspaceTaskStatus;
  priority: PriorityLevel;
  dueDate: string;
  assigneeIds: string[];
  subtasks: WorkspaceSubtask[];
  comments: CollabTaskComment[];
  attachments: CollabTaskAttachment[];
  activity: CollabTaskActivity[];
  createdAt: string;
  updatedAt: string;
}

export interface CollabChannel {
  id: string;
  name: string;
  description: string;
  isAnnouncement?: boolean;
}

export interface CollabMessageReaction {
  emoji: string;
  memberIds: string[];
}

export interface CollabMessageReply {
  id: string;
  memberId: string;
  content: string;
  timestamp: string;
}

export interface CollabMessage {
  id: string;
  channelId: string;
  memberId: string;
  content: string;
  timestamp: string;
  pinned?: boolean;
  edited?: boolean;
  attachmentNames?: string[];
  reactions: CollabMessageReaction[];
  replies: CollabMessageReply[];
}

export type CollabFolderName =
  | 'Project Documents'
  | 'Design References'
  | 'Development'
  | 'Presentations'
  | 'Reports'
  | 'Miscellaneous';

export const COLLAB_FOLDERS: CollabFolderName[] = [
  'Project Documents',
  'Design References',
  'Development',
  'Presentations',
  'Reports',
  'Miscellaneous',
];

export type CollabFileKind =
  | 'pdf'
  | 'doc'
  | 'ppt'
  | 'excel'
  | 'image'
  | 'archive'
  | 'other';

export interface CollabFile {
  id: string;
  name: string;
  kind: CollabFileKind;
  sizeLabel: string;
  sizeBytes: number;
  folder: CollabFolderName;
  uploadedById: string;
  uploadedAt: string;
  description?: string;
}

export type CollabActivityType =
  | 'member_joined'
  | 'role_changed'
  | 'task_created'
  | 'task_assigned'
  | 'task_completed'
  | 'deadline_updated'
  | 'file_uploaded'
  | 'discussion_posted'
  | 'project_updated';

export interface CollabActivityEvent {
  id: string;
  type: CollabActivityType;
  actorId: string;
  actorName: string;
  summary: string;
  target: string;
  timestamp: string;
}

export type CollabAccentPreset = 'lavender' | 'sky' | 'mint' | 'peach';

export interface CollabWorkspaceSettings {
  visibility: 'team_only' | 'organization' | 'private_invite';
  accentPreset: CollabAccentPreset;
  defaultRole: CollabRole;
  allowMemberInvites: boolean;
  notifyOnTaskAssigned: boolean;
  notifyOnDiscussionMention: boolean;
  notifyOnFileUpload: boolean;
  notifyOnDeadlineChange: boolean;
}

export interface CollabWorkspaceData {
  projectId: string;
  members: CollabMember[];
  /** Custom permission overrides per role inside this workspace (frontend-only) */
  rolePermissions: Record<CollabRole, CollabPermissionKey[]>;
  tasks: CollabTask[];
  channels: CollabChannel[];
  messages: CollabMessage[];
  files: CollabFile[];
  activity: CollabActivityEvent[];
  settings: CollabWorkspaceSettings;
}
