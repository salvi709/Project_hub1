import { offsetISODate, toISODate } from '../../lib/date';
import type { WorkspaceProject } from '../../types/domain';
import type { ProjectCollaborator } from '../projects/projectMetaStore';
import {
  COLLAB_ROLE_META,
  COLLAB_ROLE_ORDER,
  type CollabChannel,
  type CollabPermissionKey,
  type CollabRole,
  type CollabWorkspaceData,
} from './types';

export const DEFAULT_CHANNELS: CollabChannel[] = [
  {
    id: 'ch-announcements',
    name: 'announcements',
    description: 'Important milestones, release schedules, and workspace updates',
    isAnnouncement: true,
  },
  {
    id: 'ch-general',
    name: 'general',
    description: 'Daily team coordination, standups, and quick check-ins',
  },
  {
    id: 'ch-development',
    name: 'development',
    description: 'Architecture decisions, PR reviews, API contracts, and debugging',
  },
  {
    id: 'ch-design',
    name: 'design',
    description: 'Wireframes, tokens, UI reviews, and accessibility feedback',
  },
  {
    id: 'ch-resources',
    name: 'resources',
    description: 'Shared specs, reference docs, links, and meeting decks',
  },
  {
    id: 'ch-help',
    name: 'help',
    description: 'Blockers, questions, and pairing requests across the team',
  },
];

const AVATAR_SWATCHES = [
  { bg: '#EEE8FF', ink: '#5B3EC8' },
  { bg: '#E2F0FF', ink: '#245B99' },
  { bg: '#DDF5E9', ink: '#216A4B' },
  { bg: '#FFE8DC', ink: '#A94F27' },
  { bg: '#F4EBFF', ink: '#6B3FA0' },
  { bg: '#FFF1DB', ink: '#8F5B12' },
];

export function cloneDefaultRolePermissions(): Record<CollabRole, CollabPermissionKey[]> {
  const record = {} as Record<CollabRole, CollabPermissionKey[]>;
  for (const role of COLLAB_ROLE_ORDER) {
    record[role] = [...COLLAB_ROLE_META[role].defaultPermissions];
  }
  return record;
}

function inferRoleFromLabel(label: string): CollabRole {
  const normalized = label.toLowerCase();
  if (normalized.includes('owner')) return 'owner';
  if (normalized.includes('admin')) return 'admin';
  if (normalized.includes('manager') || normalized.includes('pm') || normalized.includes('lead')) {
    return 'project_manager';
  }
  if (normalized.includes('design')) return 'designer';
  if (normalized.includes('view')) return 'viewer';
  if (
    normalized.includes('dev') ||
    normalized.includes('backend') ||
    normalized.includes('frontend') ||
    normalized.includes('engineer')
  ) {
    return 'developer';
  }
  return 'member';
}

function buildEdgeGatewaySeed(projectId: string): CollabWorkspaceData {
  return {
    projectId,
    rolePermissions: cloneDefaultRolePermissions(),
    settings: {
      visibility: 'team_only',
      accentPreset: 'sky',
      defaultRole: 'developer',
      allowMemberInvites: true,
      notifyOnTaskAssigned: true,
      notifyOnDiscussionMention: true,
      notifyOnFileUpload: true,
      notifyOnDeadlineChange: true,
    },
    members: [
      {
        id: 'mem-edge-owner',
        name: 'You (Workspace Owner)',
        email: 'owner@projectflow.local',
        role: 'owner',
        status: 'online',
        title: 'Tech Lead',
        joinedAt: offsetISODate(-28),
        avatarBg: '#EEE8FF',
        avatarInk: '#5B3EC8',
        isCurrentUser: true,
      },
      {
        id: 'mem-edge-riya',
        name: 'Riya Sharma',
        email: 'riya.sharma@team.local',
        role: 'admin',
        status: 'online',
        title: 'Backend Architect',
        joinedAt: offsetISODate(-25),
        avatarBg: '#E2F0FF',
        avatarInk: '#245B99',
      },
      {
        id: 'mem-edge-arjun',
        name: 'Arjun Mehta',
        email: 'arjun.mehta@team.local',
        role: 'project_manager',
        status: 'away',
        title: 'Delivery Manager',
        joinedAt: offsetISODate(-22),
        avatarBg: '#DDF5E9',
        avatarInk: '#216A4B',
      },
      {
        id: 'mem-edge-vikram',
        name: 'Vikram Rao',
        email: 'vikram.rao@team.local',
        role: 'developer',
        status: 'online',
        title: 'Distributed Systems Engineer',
        joinedAt: offsetISODate(-18),
        avatarBg: '#FFF1DB',
        avatarInk: '#8F5B12',
      },
      {
        id: 'mem-edge-meera',
        name: 'Meera Nair',
        email: 'meera.nair@team.local',
        role: 'designer',
        status: 'busy',
        title: 'Product Designer',
        joinedAt: offsetISODate(-14),
        avatarBg: '#FFE8DC',
        avatarInk: '#A94F27',
      },
      {
        id: 'mem-edge-priya',
        name: 'Priya Iyer',
        email: 'priya.iyer@team.local',
        role: 'viewer',
        status: 'offline',
        title: 'Security Reviewer',
        joinedAt: offsetISODate(-9),
        avatarBg: '#F4F3F8',
        avatarInk: '#6C687D',
      },
    ],
    tasks: [
      {
        id: 'ctask-edge-1',
        title: 'Configure Redis sliding-window rate limiter',
        description:
          'Benchmark burst allowance, atomic Lua decrement scripts, and graceful 429 fallback when cache latency spikes.',
        status: 'in_progress',
        priority: 'urgent',
        dueDate: offsetISODate(2),
        assigneeIds: ['mem-edge-owner', 'mem-edge-riya'],
        subtasks: [
          { id: 'es1', title: 'Define per-tenant quota keys', completed: true },
          { id: 'es2', title: 'Write Lua atomic script', completed: true },
          { id: 'es3', title: 'Run 10k RPS load benchmark', completed: false },
        ],
        comments: [
          {
            id: 'ecom1',
            memberId: 'mem-edge-riya',
            content: 'P99 check-and-decrement is down to 1.1ms on staging cluster.',
            createdAt: 'Today · 10:15 AM',
          },
          {
            id: 'ecom2',
            memberId: 'mem-edge-arjun',
            content: 'Please include the burst recovery chart in Friday’s report deck.',
            createdAt: 'Today · 11:02 AM',
          },
        ],
        attachments: [
          {
            id: 'eatt1',
            name: 'token-bucket-lua.md',
            size: '18 KB',
            kind: 'doc',
            uploadedBy: 'Riya Sharma',
          },
        ],
        activity: [
          {
            id: 'ea1',
            memberId: 'mem-edge-riya',
            text: 'completed subtask "Write Lua atomic script"',
            timestamp: 'Today · 9:40 AM',
          },
          {
            id: 'ea2',
            memberId: 'mem-edge-arjun',
            text: 'updated priority to Urgent',
            timestamp: 'Yesterday · 4:10 PM',
          },
        ],
        createdAt: offsetISODate(-10),
        updatedAt: offsetISODate(0),
      },
      {
        id: 'ctask-edge-2',
        title: 'Review upstream circuit-breaker backoff policy',
        description:
          'Confirm exponential retry intervals and jitter ceilings before enabling auto-recovery in production.',
        status: 'review',
        priority: 'high',
        dueDate: offsetISODate(-1),
        assigneeIds: ['mem-edge-vikram', 'mem-edge-priya'],
        subtasks: [
          { id: 'es4', title: 'Draft SLA failure thresholds', completed: true },
          { id: 'es5', title: 'Security sign-off on fallback headers', completed: false },
        ],
        comments: [
          {
            id: 'ecom3',
            memberId: 'mem-edge-priya',
            content: 'Added notes on Retry-After exposure for unauthenticated endpoints.',
            createdAt: 'Yesterday · 5:20 PM',
          },
        ],
        attachments: [],
        activity: [
          {
            id: 'ea3',
            memberId: 'mem-edge-vikram',
            text: 'moved task to Review',
            timestamp: 'Yesterday · 3:05 PM',
          },
        ],
        createdAt: offsetISODate(-12),
        updatedAt: offsetISODate(-1),
      },
      {
        id: 'ctask-edge-3',
        title: 'Design gateway telemetry status card',
        description:
          'Provide airy Fresh Lavender dashboard mocks for request latency, cache hits, and error budget.',
        status: 'todo',
        priority: 'medium',
        dueDate: offsetISODate(5),
        assigneeIds: ['mem-edge-meera'],
        subtasks: [
          { id: 'es6', title: 'Explore chart layout options', completed: true },
          { id: 'es7', title: 'Finalize mobile breakpoints', completed: false },
        ],
        comments: [],
        attachments: [
          {
            id: 'eatt2',
            name: 'telemetry-dashboard-v2.png',
            size: '1.4 MB',
            kind: 'image',
            uploadedBy: 'Meera Nair',
          },
        ],
        activity: [
          {
            id: 'ea4',
            memberId: 'mem-edge-arjun',
            text: 'assigned Meera Nair',
            timestamp: '2 days ago',
          },
        ],
        createdAt: offsetISODate(-6),
        updatedAt: offsetISODate(-2),
      },
      {
        id: 'ctask-edge-4',
        title: 'Publish OpenAPI v3 gateway spec',
        description:
          'Document public endpoints, auth scopes, and rate-limit response headers for partner integrations.',
        status: 'done',
        priority: 'high',
        dueDate: offsetISODate(-3),
        assigneeIds: ['mem-edge-riya', 'mem-edge-arjun'],
        subtasks: [
          { id: 'es8', title: 'Validate error schemas', completed: true },
          { id: 'es9', title: 'Share Swagger preview bundle', completed: true },
        ],
        comments: [],
        attachments: [
          {
            id: 'eatt3',
            name: 'edge-gateway-openapi-v3.pdf',
            size: '2.1 MB',
            kind: 'pdf',
            uploadedBy: 'Riya Sharma',
          },
        ],
        activity: [
          {
            id: 'ea5',
            memberId: 'mem-edge-riya',
            text: 'marked task completed',
            timestamp: '3 days ago',
          },
        ],
        createdAt: offsetISODate(-15),
        updatedAt: offsetISODate(-3),
      },
      {
        id: 'ctask-edge-5',
        title: 'Prepare Q4 architecture load-test deck',
        description: 'Summarize latency curves, cluster autoscaling limits, and failover drills.',
        status: 'backlog',
        priority: 'low',
        dueDate: offsetISODate(9),
        assigneeIds: ['mem-edge-owner', 'mem-edge-arjun'],
        subtasks: [],
        comments: [],
        attachments: [],
        activity: [],
        createdAt: offsetISODate(-4),
        updatedAt: offsetISODate(-4),
      },
    ],
    channels: DEFAULT_CHANNELS,
    messages: [
      {
        id: 'emsg-1',
        channelId: 'ch-announcements',
        memberId: 'mem-edge-arjun',
        content:
          'Sprint 4 freeze starts Friday at 5:00 PM. Please make sure all rate-limiter benchmarks and SLA review notes are attached inside Files & Documents before standup.',
        timestamp: 'Today · 9:00 AM',
        pinned: true,
        reactions: [
          { emoji: '✅', memberIds: ['mem-edge-owner', 'mem-edge-riya', 'mem-edge-vikram'] },
          { emoji: '🚀', memberIds: ['mem-edge-meera'] },
        ],
        replies: [
          {
            id: 'erep-1',
            memberId: 'mem-edge-riya',
            content: 'Benchmark CSV and Lua script docs are queued for upload this afternoon.',
            timestamp: 'Today · 9:18 AM',
          },
        ],
      },
      {
        id: 'emsg-2',
        channelId: 'ch-general',
        memberId: 'mem-edge-owner',
        content:
          'Welcome to the Edge API Gateway collab workspace! Use #development for latency findings and #design for telemetry card feedback.',
        timestamp: 'Yesterday · 11:30 AM',
        pinned: true,
        reactions: [{ emoji: '👋', memberIds: ['mem-edge-riya', 'mem-edge-arjun', 'mem-edge-meera'] }],
        replies: [],
      },
      {
        id: 'emsg-3',
        channelId: 'ch-general',
        memberId: 'mem-edge-meera',
        content:
          'Uploaded the updated Fresh Lavender telemetry dashboard preview in Design References. Would love quick feedback on the p99 latency card hierarchy.',
        timestamp: 'Today · 10:42 AM',
        attachmentNames: ['telemetry-dashboard-v2.png'],
        reactions: [{ emoji: '❤️', memberIds: ['mem-edge-owner', 'mem-edge-arjun'] }],
        replies: [],
      },
      {
        id: 'emsg-4',
        channelId: 'ch-development',
        memberId: 'mem-edge-riya',
        content:
          'Sliding-window Lua script passed 10k RPS burst testing with zero drift across 3 Redis shards. Waiting on final Retry-After header sign-off from @Priya.',
        timestamp: 'Today · 10:12 AM',
        attachmentNames: ['redis-benchmark-summary.xlsx'],
        reactions: [
          { emoji: '🎉', memberIds: ['mem-edge-owner', 'mem-edge-vikram', 'mem-edge-arjun'] },
        ],
        replies: [
          {
            id: 'erep-2',
            memberId: 'mem-edge-priya',
            content: 'Reviewing the unauthenticated header case now — will approve before EOD.',
            timestamp: 'Today · 10:55 AM',
          },
        ],
      },
      {
        id: 'emsg-5',
        channelId: 'ch-design',
        memberId: 'mem-edge-meera',
        content:
          'Swapped dense error badges for soft peach warnings so the status bar feels calmer during spikes.',
        timestamp: 'Yesterday · 3:25 PM',
        reactions: [{ emoji: '👍', memberIds: ['mem-edge-owner', 'mem-edge-riya'] }],
        replies: [],
      },
      {
        id: 'emsg-6',
        channelId: 'ch-resources',
        memberId: 'mem-edge-arjun',
        content:
          'Pinned the OpenAPI v3 specification and Q4 gateway architecture deck in Project Documents & Presentations.',
        timestamp: '2 days ago',
        attachmentNames: ['edge-gateway-openapi-v3.pdf', 'q4-architecture-deck.pptx'],
        reactions: [{ emoji: '👀', memberIds: ['mem-edge-vikram'] }],
        replies: [],
      },
    ],
    files: [
      {
        id: 'efile-1',
        name: 'edge-gateway-openapi-v3.pdf',
        kind: 'pdf',
        sizeLabel: '2.1 MB',
        sizeBytes: 2202009,
        folder: 'Project Documents',
        uploadedById: 'mem-edge-riya',
        uploadedAt: offsetISODate(-3),
        description: 'Official public API specification covering auth scopes and rate-limit headers.',
      },
      {
        id: 'efile-2',
        name: 'gateway-sla-policy-draft.docx',
        kind: 'doc',
        sizeLabel: '412 KB',
        sizeBytes: 421888,
        folder: 'Project Documents',
        uploadedById: 'mem-edge-arjun',
        uploadedAt: offsetISODate(-5),
        description: 'Upstream retry expectations and escalation protocol.',
      },
      {
        id: 'efile-3',
        name: 'telemetry-dashboard-v2.png',
        kind: 'image',
        sizeLabel: '1.4 MB',
        sizeBytes: 1468006,
        folder: 'Design References',
        uploadedById: 'mem-edge-meera',
        uploadedAt: offsetISODate(0),
        description: 'Fresh Lavender dashboard mockup for live latency and cache-hit metrics.',
      },
      {
        id: 'efile-4',
        name: 'redis-benchmark-summary.xlsx',
        kind: 'excel',
        sizeLabel: '860 KB',
        sizeBytes: 880640,
        folder: 'Reports',
        uploadedById: 'mem-edge-vikram',
        uploadedAt: offsetISODate(-1),
        description: '10k RPS throughput and p99 latency breakdown across shards.',
      },
      {
        id: 'efile-5',
        name: 'q4-architecture-deck.pptx',
        kind: 'ppt',
        sizeLabel: '5.3 MB',
        sizeBytes: 5557452,
        folder: 'Presentations',
        uploadedById: 'mem-edge-arjun',
        uploadedAt: offsetISODate(-2),
        description: 'Stakeholder review deck for edge failover architecture.',
      },
      {
        id: 'efile-6',
        name: 'lua-rate-limiter-bundle.zip',
        kind: 'archive',
        sizeLabel: '3.2 MB',
        sizeBytes: 3355443,
        folder: 'Development',
        uploadedById: 'mem-edge-riya',
        uploadedAt: offsetISODate(-1),
        description: 'Reference Lua scripts and k6 load test configs.',
      },
    ],
    activity: [
      {
        id: 'eact-1',
        type: 'file_uploaded',
        actorId: 'mem-edge-meera',
        actorName: 'Meera Nair',
        summary: 'uploaded file to Design References',
        target: 'telemetry-dashboard-v2.png',
        timestamp: 'Today · 10:42 AM',
      },
      {
        id: 'eact-2',
        type: 'discussion_posted',
        actorId: 'mem-edge-riya',
        actorName: 'Riya Sharma',
        summary: 'posted in #development',
        target: 'Sliding-window Lua script passed 10k RPS',
        timestamp: 'Today · 10:12 AM',
      },
      {
        id: 'eact-3',
        type: 'task_assigned',
        actorId: 'mem-edge-arjun',
        actorName: 'Arjun Mehta',
        summary: 'assigned Meera Nair to task',
        target: 'Design gateway telemetry status card',
        timestamp: 'Yesterday · 4:50 PM',
      },
      {
        id: 'eact-4',
        type: 'role_changed',
        actorId: 'mem-edge-owner',
        actorName: 'You',
        summary: 'changed Priya Iyer role to Viewer',
        target: 'Security Reviewer',
        timestamp: '2 days ago',
      },
      {
        id: 'eact-5',
        type: 'task_completed',
        actorId: 'mem-edge-riya',
        actorName: 'Riya Sharma',
        summary: 'completed task',
        target: 'Publish OpenAPI v3 gateway spec',
        timestamp: '3 days ago',
      },
      {
        id: 'eact-6',
        type: 'member_joined',
        actorId: 'mem-edge-priya',
        actorName: 'Priya Iyer',
        summary: 'joined the workspace',
        target: 'Edge API Gateway',
        timestamp: '9 days ago',
      },
    ],
  };
}

function buildDesignSystemSeed(projectId: string): CollabWorkspaceData {
  return {
    projectId,
    rolePermissions: cloneDefaultRolePermissions(),
    settings: {
      visibility: 'organization',
      accentPreset: 'lavender',
      defaultRole: 'designer',
      allowMemberInvites: true,
      notifyOnTaskAssigned: true,
      notifyOnDiscussionMention: true,
      notifyOnFileUpload: false,
      notifyOnDeadlineChange: true,
    },
    members: [
      {
        id: 'mem-ds-owner',
        name: 'You (Workspace Owner)',
        email: 'owner@projectflow.local',
        role: 'owner',
        status: 'online',
        title: 'Product Lead',
        joinedAt: offsetISODate(-30),
        avatarBg: '#EEE8FF',
        avatarInk: '#5B3EC8',
        isCurrentUser: true,
      },
      {
        id: 'mem-ds-ananya',
        name: 'Ananya Patel',
        email: 'ananya.patel@team.local',
        role: 'admin',
        status: 'online',
        title: 'Design Lead',
        joinedAt: offsetISODate(-29),
        avatarBg: '#FFE8DC',
        avatarInk: '#A94F27',
      },
      {
        id: 'mem-ds-kabir',
        name: 'Kabir Verma',
        email: 'kabir.verma@team.local',
        role: 'developer',
        status: 'online',
        title: 'Frontend Engineer',
        joinedAt: offsetISODate(-27),
        avatarBg: '#E2F0FF',
        avatarInk: '#245B99',
      },
      {
        id: 'mem-ds-tara',
        name: 'Tara Sen',
        email: 'tara.sen@team.local',
        role: 'designer',
        status: 'away',
        title: 'UI Systems Designer',
        joinedAt: offsetISODate(-20),
        avatarBg: '#DDF5E9',
        avatarInk: '#216A4B',
      },
      {
        id: 'mem-ds-sanya',
        name: 'Sanya Gupta',
        email: 'sanya.gupta@team.local',
        role: 'member',
        status: 'offline',
        title: 'Documentation Writer',
        joinedAt: offsetISODate(-12),
        avatarBg: '#FFF1DB',
        avatarInk: '#8F5B12',
      },
    ],
    tasks: [
      {
        id: 'ctask-ds-1',
        title: 'Publish spacing & radius guidelines',
        description: 'Document rounded-lg controls, rounded-xl cards, and soft lavender shadows.',
        status: 'done',
        priority: 'medium',
        dueDate: offsetISODate(-3),
        assigneeIds: ['mem-ds-ananya', 'mem-ds-sanya'],
        subtasks: [
          { id: 'dss1', title: 'Export token reference sheet', completed: true },
          { id: 'dss2', title: 'Add responsive table examples', completed: true },
        ],
        comments: [],
        attachments: [],
        activity: [
          {
            id: 'dsa1',
            memberId: 'mem-ds-ananya',
            text: 'marked task completed',
            timestamp: '3 days ago',
          },
        ],
        createdAt: offsetISODate(-18),
        updatedAt: offsetISODate(-3),
      },
      {
        id: 'ctask-ds-2',
        title: 'Audit keyboard focus rings across dialogs',
        description: 'Ensure visible violet focus outlines pass WCAG AA on white & lavender surfaces.',
        status: 'in_progress',
        priority: 'high',
        dueDate: offsetISODate(3),
        assigneeIds: ['mem-ds-kabir', 'mem-ds-tara'],
        subtasks: [
          { id: 'dss3', title: 'Check DropdownMenu focus trap', completed: true },
          { id: 'dss4', title: 'Check Tabs roving tabindex', completed: false },
        ],
        comments: [
          {
            id: 'dscom1',
            memberId: 'mem-ds-kabir',
            content: 'Tabs roving focus is clean; updating dialog close button ring contrast.',
            createdAt: 'Today · 9:30 AM',
          },
        ],
        attachments: [],
        activity: [],
        createdAt: offsetISODate(-7),
        updatedAt: offsetISODate(0),
      },
      {
        id: 'ctask-ds-3',
        title: 'Build pastel badge usage cheat sheet',
        description: 'Clarify when to choose Lavender, Sky, Mint, and Peach across status indicators.',
        status: 'todo',
        priority: 'low',
        dueDate: offsetISODate(6),
        assigneeIds: ['mem-ds-tara', 'mem-ds-owner'],
        subtasks: [],
        comments: [],
        attachments: [],
        activity: [],
        createdAt: offsetISODate(-5),
        updatedAt: offsetISODate(-5),
      },
    ],
    channels: DEFAULT_CHANNELS,
    messages: [
      {
        id: 'dsmsg-1',
        channelId: 'ch-announcements',
        memberId: 'mem-ds-ananya',
        content:
          'Editorial Design System v2.1 tokens are locked. All new components should reference --ph-* CSS variables instead of raw hex literals.',
        timestamp: '2 days ago',
        pinned: true,
        reactions: [{ emoji: '🎉', memberIds: ['mem-ds-owner', 'mem-ds-kabir', 'mem-ds-tara'] }],
        replies: [],
      },
      {
        id: 'dsmsg-2',
        channelId: 'ch-design',
        memberId: 'mem-ds-tara',
        content:
          'Shared the updated Fresh Lavender spacing guide PDF in Design References for quick review.',
        timestamp: 'Today · 10:05 AM',
        attachmentNames: ['lavender-spacing-guide.pdf'],
        reactions: [{ emoji: '❤️', memberIds: ['mem-ds-ananya'] }],
        replies: [],
      },
    ],
    files: [
      {
        id: 'dsfile-1',
        name: 'lavender-spacing-guide.pdf',
        kind: 'pdf',
        sizeLabel: '1.8 MB',
        sizeBytes: 1887436,
        folder: 'Design References',
        uploadedById: 'mem-ds-tara',
        uploadedAt: offsetISODate(0),
        description: 'Grid rhythm, spacing scale, and radius rules for ProjectFlow.',
      },
      {
        id: 'dsfile-2',
        name: 'component-audit-matrix.xlsx',
        kind: 'excel',
        sizeLabel: '540 KB',
        sizeBytes: 552960,
        folder: 'Reports',
        uploadedById: 'mem-ds-ananya',
        uploadedAt: offsetISODate(-4),
        description: 'Accessibility and keyboard-navigation checklist per primitive.',
      },
      {
        id: 'dsfile-3',
        name: 'design-system-kickoff.pptx',
        kind: 'ppt',
        sizeLabel: '4.1 MB',
        sizeBytes: 4299161,
        folder: 'Presentations',
        uploadedById: 'mem-ds-ananya',
        uploadedAt: offsetISODate(-10),
        description: 'Visual direction overview and typography hierarchy.',
      },
    ],
    activity: [
      {
        id: 'dsact-1',
        type: 'file_uploaded',
        actorId: 'mem-ds-tara',
        actorName: 'Tara Sen',
        summary: 'uploaded file to Design References',
        target: 'lavender-spacing-guide.pdf',
        timestamp: 'Today · 10:05 AM',
      },
      {
        id: 'dsact-2',
        type: 'task_completed',
        actorId: 'mem-ds-ananya',
        actorName: 'Ananya Patel',
        summary: 'completed task',
        target: 'Publish spacing & radius guidelines',
        timestamp: '3 days ago',
      },
      {
        id: 'dsact-3',
        type: 'discussion_posted',
        actorId: 'mem-ds-ananya',
        actorName: 'Ananya Patel',
        summary: 'posted announcement in #announcements',
        target: 'Editorial Design System v2.1 tokens locked',
        timestamp: '2 days ago',
      },
    ],
  };
}

export function createCollabWorkspaceSeed(
  project: Pick<WorkspaceProject, 'id' | 'name' | 'createdAt'>,
  existingCollaborators: ProjectCollaborator[] = []
): CollabWorkspaceData {
  if (project.id === 'proj-sample-2') {
    return buildEdgeGatewaySeed(project.id);
  }
  if (project.id === 'proj-sample-3') {
    return buildDesignSystemSeed(project.id);
  }

  const today = toISODate(new Date());
  const ownerMember = {
    id: `mem-${project.id}-owner`,
    name: 'You (Workspace Owner)',
    email: 'owner@projectflow.local',
    role: 'owner' as CollabRole,
    status: 'online' as const,
    title: 'Project Owner',
    joinedAt: project.createdAt || today,
    avatarBg: '#EEE8FF',
    avatarInk: '#5B3EC8',
    isCurrentUser: true,
  };

  const mappedCollaborators = existingCollaborators.map((c, idx) => {
    const swatch = AVATAR_SWATCHES[(idx + 1) % AVATAR_SWATCHES.length];
    return {
      id: `mem-${project.id}-${c.id}`,
      name: c.name,
      email: c.email || `${c.name.toLowerCase().replace(/\s+/g, '.')}@team.local`,
      role: inferRoleFromLabel(c.role),
      status: idx === 0 ? ('online' as const) : ('away' as const),
      title: c.role || 'Collaborator',
      joinedAt: today,
      avatarBg: swatch.bg,
      avatarInk: swatch.ink,
    };
  });

  return {
    projectId: project.id,
    rolePermissions: cloneDefaultRolePermissions(),
    settings: {
      visibility: 'team_only',
      accentPreset: 'lavender',
      defaultRole: 'member',
      allowMemberInvites: true,
      notifyOnTaskAssigned: true,
      notifyOnDiscussionMention: true,
      notifyOnFileUpload: true,
      notifyOnDeadlineChange: true,
    },
    members: [ownerMember, ...mappedCollaborators],
    tasks: [],
    channels: DEFAULT_CHANNELS.map((c) => ({ ...c })),
    messages: [
      {
        id: `msg-${project.id}-welcome`,
        channelId: 'ch-announcements',
        memberId: ownerMember.id,
        content: `Welcome to the dedicated ${project.name} workspace! Add team members, create tasks with assignees, share files, and coordinate inside channels.`,
        timestamp: 'Just now',
        pinned: true,
        reactions: [{ emoji: '🚀', memberIds: [ownerMember.id] }],
        replies: [],
      },
    ],
    files: [],
    activity: [
      {
        id: `act-${project.id}-created`,
        type: 'project_updated',
        actorId: ownerMember.id,
        actorName: 'You',
        summary: 'initialized dedicated collab workspace',
        target: project.name,
        timestamp: 'Just now',
      },
    ],
  };
}
