import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Globe,
  Lock,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import type { PriorityLevel } from '../../types/database';
import type { WorkspaceProject } from '../../types/domain';
import { createActivityEvent } from '../../features/collab/collabStore';
import {
  COLLAB_ROLE_META,
  COLLAB_ROLE_ORDER,
  type CollabAccentPreset,
  type CollabRole,
  type CollabSection,
  type CollabWorkspaceData,
} from '../../features/collab/types';
import { useProjectMeta } from '../../features/projects/projectMetaStore';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { Button } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Switch } from '../ui/Switch';
import { Textarea } from '../ui/Textarea';
import { useToast } from '../ui/ToastProvider';

interface CollabSettingsTabProps {
  project: WorkspaceProject;
  data: CollabWorkspaceData;
  updateWorkspace: (updater: (prev: CollabWorkspaceData) => CollabWorkspaceData) => void;
  resetWorkspace: () => void;
  deleteWorkspaceData: () => void;
  onNavigateSection: (section: CollabSection) => void;
}

const ACCENT_PRESETS: {
  id: CollabAccentPreset;
  label: string;
  swatch: string;
  soft: string;
  border: string;
}[] = [
  { id: 'lavender', label: 'Obsidian', swatch: '#111111', soft: '#F4F4F4', border: '#D4D4D4' },
  { id: 'sky', label: 'Graphite', swatch: '#404040', soft: '#F4F4F4', border: '#D4D4D4' },
  { id: 'mint', label: 'Charcoal', swatch: '#262626', soft: '#EDEDED', border: '#CCCCCC' },
  { id: 'peach', label: 'Stone', swatch: '#666666', soft: '#F8F8F8', border: '#D4D4D4' },
];

const VISIBILITY_OPTIONS: {
  value: CollabWorkspaceData['settings']['visibility'];
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: 'private_invite',
    label: 'Invite Only',
    description: 'Only explicitly listed workspace members can open this project.',
    Icon: Lock,
  },
  {
    value: 'team_only',
    label: 'Team Only',
    description: 'Visible to collaborators assigned to this project group.',
    Icon: Users,
  },
  {
    value: 'organization',
    label: 'Organization Preview',
    description: 'Discoverable by anyone inside your organization (UI preview).',
    Icon: Globe,
  },
];

export const CollabSettingsTab: React.FC<CollabSettingsTabProps> = ({
  project,
  data,
  updateWorkspace,
  resetWorkspace,
  deleteWorkspaceData,
  onNavigateSection,
}) => {
  const navigate = useNavigate();
  const { updateProject, deleteProject } = useWorkspace();
  const { deleteMeta } = useProjectMeta();
  const { toast } = useToast();

  const currentUser = data.members.find((m) => m.isCurrentUser) ?? data.members[0];

  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [category, setCategory] = useState(project.category);
  const [priority, setPriority] = useState<PriorityLevel>(project.priority);
  const [targetDate, setTargetDate] = useState(project.targetDate);

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleSaveProjectInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    updateProject(project.id, {
      name: trimmedName,
      description: description.trim(),
      category: category.trim() || 'Team',
      priority,
      targetDate,
    });

    updateWorkspace((prev) => ({
      ...prev,
      activity: [
        createActivityEvent(
          'project_updated',
          currentUser?.id ?? 'owner',
          currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
          'updated workspace details for',
          trimmedName
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));

    toast({ title: 'Workspace updated', description: trimmedName, variant: 'success' });
  };

  const updateSettings = (
    patch: Partial<CollabWorkspaceData['settings']>
  ) => {
    updateWorkspace((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const handleResetWorkspace = () => {
    resetWorkspace();
    setResetDialogOpen(false);
    toast({
      title: 'Sample workspace restored',
      description: `Reset preview data for ${project.name}.`,
    });
  };

  const handleDeleteWorkspace = () => {
    const projectName = project.name;
    deleteWorkspaceData();
    deleteProject(project.id);
    deleteMeta(project.id);
    setDeleteDialogOpen(false);
    toast({
      title: 'Collab workspace deleted',
      description: `${projectName} was removed.`,
    });
    navigate('/projects?tab=collab');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Column */}
      <div className="space-y-5 lg:col-span-7">
        {/* Project Info Editor */}
        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
            <div>
              <CardTitle>Project Information</CardTitle>
              <CardDescription>
                Basic metadata displayed in the Collab Workspace header and directory.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSaveProjectInfo} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ws-name"
                  className="text-xs font-medium text-[var(--pf-text-secondary)]"
                >
                  Workspace Name
                </label>
                <Input
                  id="ws-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ws-desc"
                  className="text-xs font-medium text-[var(--pf-text-secondary)]"
                >
                  Description
                </label>
                <Textarea
                  id="ws-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the team's goals and scope..."
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="ws-cat"
                    className="text-xs font-medium text-[var(--pf-text-secondary)]"
                  >
                    Category
                  </label>
                  <Input
                    id="ws-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Engineering"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="ws-priority"
                    className="text-xs font-medium text-[var(--pf-text-secondary)]"
                  >
                    Priority
                  </label>
                  <Select
                    id="ws-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="ws-deadline"
                    className="text-xs font-medium text-[var(--pf-text-secondary)]"
                  >
                    Target Deadline
                  </label>
                  <Input
                    id="ws-deadline"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Changes</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Visibility & Access */}
        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
            <div>
              <CardTitle className="inline-flex items-center gap-2">
                <Shield className="h-4 w-4 text-[var(--pf-primary)]" />
                <span>Visibility &amp; Member Access</span>
              </CardTitle>
              <CardDescription>
                Configure preview visibility and default role assignments for this workspace.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigateSection('members')}
            >
              Manage Roles
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {VISIBILITY_OPTIONS.map((opt) => {
                const active = data.settings.visibility === opt.value;
                const Icon = opt.Icon;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateSettings({ visibility: opt.value })}
                    className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)]/55'
                        : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--pf-text-primary)]">
                      <Icon className="h-3.5 w-3.5 text-[var(--pf-primary)]" />
                      <span>{opt.label}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--pf-text-secondary)]">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                  Default role for new members
                </p>
                <p className="text-[11px] text-[var(--pf-text-secondary)]">
                  Applied when adding someone to this workspace (preview only).
                </p>
              </div>
              <Select
                aria-label="Default role for new members"
                value={data.settings.defaultRole}
                onChange={(e) => updateSettings({ defaultRole: e.target.value as CollabRole })}
                className="w-44 bg-[var(--pf-bg-elevated)] text-xs"
              >
                {COLLAB_ROLE_ORDER.filter((r) => r !== 'owner').map((role) => (
                  <option key={role} value={role}>
                    {COLLAB_ROLE_META[role].label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--pf-border-default)] p-3.5">
              <div>
                <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                  Allow members to add preview collaborators
                </p>
                <p className="text-[11px] text-[var(--pf-text-secondary)]">
                  Real invitation emails and server-side RBAC are not active in this phase.
                </p>
              </div>
              <Switch
                checked={data.settings.allowMemberInvites}
                onCheckedChange={(checked) => updateSettings({ allowMemberInvites: checked })}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Column */}
      <div className="space-y-5 lg:col-span-5">
        {/* Appearance Accent */}
        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
            <div>
              <CardTitle className="inline-flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--pf-primary)]" />
                <span>Workspace Accent Tint</span>
              </CardTitle>
              <CardDescription>
                Personalize this Collab Workspace header within the monochrome design system.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2.5 pt-4">
            {ACCENT_PRESETS.map((preset) => {
              const active = data.settings.accentPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    updateSettings({ accentPreset: preset.id });
                    toast({ title: 'Workspace tint updated', description: preset.label });
                  }}
                  className="flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-semibold transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? preset.soft : '#FFFFFF',
                    borderColor: active ? preset.swatch : 'var(--pf-border-default)',
                  }}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-full ring-2 ring-[var(--pf-bg-elevated)] shadow-sm"
                    style={{ backgroundColor: preset.swatch }}
                  />
                  <span className="text-[var(--pf-text-primary)]">{preset.label}</span>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-3">
            <div>
              <CardTitle className="inline-flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--pf-primary)]" />
                <span>Notification Preferences</span>
              </CardTitle>
              <CardDescription>
                Local preview preferences scoped to this workspace.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--pf-border-default)] pt-1">
            {[
              {
                key: 'notifyOnTaskAssigned' as const,
                title: 'Task assignments',
                desc: 'Alert when a task is assigned to you',
              },
              {
                key: 'notifyOnDiscussionMention' as const,
                title: 'Discussion mentions',
                desc: 'Alert on new channel replies and pins',
              },
              {
                key: 'notifyOnFileUpload' as const,
                title: 'File uploads',
                desc: 'Alert when teammates share new documents',
              },
              {
                key: 'notifyOnDeadlineChange' as const,
                title: 'Deadline updates',
                desc: 'Alert when task or milestone dates shift',
              },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[var(--pf-text-muted)]">{item.desc}</p>
                </div>
                <Switch
                  checked={data.settings[item.key]}
                  onCheckedChange={(checked) => updateSettings({ [item.key]: checked })}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-[var(--ph-error-border)] bg-[var(--pf-bg-subtle)]">
          <CardHeader className="border-b border-[var(--ph-error-border)] pb-3">
            <div>
              <CardTitle className="inline-flex items-center gap-2 text-[var(--ph-error-ink)]">
                <AlertTriangle className="h-4 w-4" />
                <span>Danger Zone</span>
              </CardTitle>
              <CardDescription>
                Destructive actions affecting only this Collab Workspace.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--ph-error-border)] bg-[var(--pf-bg-elevated)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                  Reset Sample Data
                </p>
                <p className="text-[11px] text-[var(--pf-text-muted)]">
                  Restore default preview members, tasks, channels, and files.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setResetDialogOpen(true)}
                className="shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </Button>
            </div>

            <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--ph-error-border)] bg-[var(--pf-bg-elevated)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--ph-error-ink)]">
                  Delete Collab Workspace
                </p>
                <p className="text-[11px] text-[var(--pf-text-muted)]">
                  Removes this project and all its workspace preview data.
                </p>
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
                className="shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reset Confirmation */}
      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogTitle>Reset Workspace Preview Data?</DialogTitle>
          <DialogDescription>
            This restores default sample tasks, members, discussions, files, and activity for{' '}
            <span className="font-semibold text-[var(--pf-text-primary)]">{project.name}</span>.
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setResetDialogOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleResetWorkspace}>
              Reset Data
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogTitle>Delete Collab Workspace?</DialogTitle>
          <DialogDescription>
            Permanently remove{' '}
            <span className="font-semibold text-[var(--pf-text-primary)]">{project.name}</span> and
            all members, tasks, discussions, and files stored in this workspace?
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeleteWorkspace}
            >
              Delete Workspace
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
