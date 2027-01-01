import React, { useMemo, useState } from 'react';
import {
  Check,
  Mail,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { toISODate } from '../../lib/date';
import { isTaskDone } from '../../lib/statusMeta';
import { createActivityEvent } from '../../features/collab/collabStore';
import {
  COLLAB_PERMISSIONS,
  COLLAB_ROLE_META,
  COLLAB_ROLE_ORDER,
  type CollabMember,
  type CollabMemberStatus,
  type CollabPermissionKey,
  type CollabRole,
  type CollabWorkspaceData,
} from '../../features/collab/types';
import { Button } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/Dialog';
import { EmptyState } from '../ui/EmptyState';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useToast } from '../ui/ToastProvider';
import { CollabAvatar, STATUS_LABEL } from './CollabAvatar';

interface CollabMembersTabProps {
  data: CollabWorkspaceData;
  updateWorkspace: (updater: (prev: CollabWorkspaceData) => CollabWorkspaceData) => void;
}

const AVATAR_SWATCHES = [
  { bg: '#F5F5F5', ink: '#111111' },
  { bg: '#F5F5F5', ink: '#262626' },
  { bg: '#F5F5F5', ink: '#111111' },
  { bg: '#F5F5F5', ink: '#404040' },
  { bg: '#F5F5F5', ink: '#262626' },
];

export const CollabMembersTab: React.FC<CollabMembersTabProps> = ({
  data,
  updateWorkspace,
}) => {
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<'members' | 'permissions'>('members');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | CollabRole>('all');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newRole, setNewRole] = useState<CollabRole>(data.settings.defaultRole);

  const memberTaskStats = useMemo(() => {
    const map = new Map<string, { assigned: number; completed: number }>();
    for (const member of data.members) {
      map.set(member.id, { assigned: 0, completed: 0 });
    }
    for (const task of data.tasks) {
      const done = isTaskDone(task.status);
      for (const id of task.assigneeIds) {
        const entry = map.get(id);
        if (entry) {
          entry.assigned += 1;
          if (done) entry.completed += 1;
        }
      }
    }
    return map;
  }, [data.members, data.tasks]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.members.filter((m) => {
      if (roleFilter !== 'all' && m.role !== roleFilter) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.email.toLowerCase().includes(q) &&
        !m.title.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data.members, search, roleFilter]);

  const selectedMember = selectedMemberId
    ? data.members.find((m) => m.id === selectedMemberId) ?? null
    : null;

  const currentUser = data.members.find((m) => m.isCurrentUser) ?? data.members[0];

  const handleChangeRole = (member: CollabMember, nextRole: CollabRole) => {
    if (member.role === nextRole) return;
    updateWorkspace((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === member.id ? { ...m, role: nextRole } : m)),
      activity: [
        createActivityEvent(
          'role_changed',
          currentUser?.id ?? 'owner',
          currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
          `changed ${member.name}'s role to ${COLLAB_ROLE_META[nextRole].label}`,
          member.title
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));
    toast({
      title: 'Role updated (frontend preview)',
      description: `${member.name} is now assigned ${COLLAB_ROLE_META[nextRole].label}.`,
      variant: 'success',
    });
  };

  const handleChangeStatus = (member: CollabMember, status: CollabMemberStatus) => {
    updateWorkspace((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === member.id ? { ...m, status } : m)),
    }));
  };

  const handleRemoveMember = (member: CollabMember) => {
    if (member.isCurrentUser) {
      toast({
        title: 'Cannot remove owner',
        description: 'You cannot remove your own workspace owner profile.',
        variant: 'warning',
      });
      return;
    }
    updateWorkspace((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== member.id),
      tasks: prev.tasks.map((t) => ({
        ...t,
        assigneeIds: t.assigneeIds.filter((id) => id !== member.id),
      })),
      activity: [
        createActivityEvent(
          'role_changed',
          currentUser?.id ?? 'owner',
          currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
          'removed member from workspace',
          member.name
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));
    setSelectedMemberId(null);
    toast({
      title: 'Member removed (preview)',
      description: `${member.name} was removed from this workspace only.`,
    });
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;
    const swatch = AVATAR_SWATCHES[data.members.length % AVATAR_SWATCHES.length];
    const nextMember: CollabMember = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      email: newEmail.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@team.local`,
      role: newRole,
      status: 'online',
      title: newTitle.trim() || COLLAB_ROLE_META[newRole].label,
      joinedAt: toISODate(new Date()),
      avatarBg: swatch.bg,
      avatarInk: swatch.ink,
    };

    updateWorkspace((prev) => ({
      ...prev,
      members: [...prev.members, nextMember],
      activity: [
        createActivityEvent(
          'member_joined',
          nextMember.id,
          nextMember.name,
          `joined as ${COLLAB_ROLE_META[newRole].label}`,
          'Collab Workspace'
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));

    toast({
      title: 'Member added (preview only)',
      description: `${cleanName} added to this workspace. No email invitation was sent.`,
      variant: 'success',
    });
    setNewName('');
    setNewEmail('');
    setNewTitle('');
    setNewRole(data.settings.defaultRole);
    setAddOpen(false);
  };

  const handleTogglePermission = (role: CollabRole, permKey: CollabPermissionKey) => {
    if (role === 'owner' || permKey === 'view_workspace') return;
    updateWorkspace((prev) => {
      const currentPerms = prev.rolePermissions[role] ?? [];
      const hasPerm = currentPerms.includes(permKey);
      const nextPerms = hasPerm
        ? currentPerms.filter((k) => k !== permKey)
        : [...currentPerms, permKey];
      return {
        ...prev,
        rolePermissions: {
          ...prev.rolePermissions,
          [role]: nextPerms,
        },
        activity: [
          createActivityEvent(
            'role_changed',
            currentUser?.id ?? 'owner',
            currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
            `${hasPerm ? 'disabled' : 'enabled'} permission for ${COLLAB_ROLE_META[role].label}`,
            COLLAB_PERMISSIONS.find((p) => p.key === permKey)?.label ?? permKey
          ),
          ...prev.activity,
        ].slice(0, 60),
      };
    });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3 shadow-[var(--pf-shadow-sm)] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('members')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'members'
                  ? 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]'
                  : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Members ({data.members.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('permissions')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'permissions'
                  ? 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]'
                  : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Roles &amp; Permissions</span>
            </button>
          </div>

          {viewMode === 'members' && (
            <>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search members..."
                  className="pl-8"
                />
              </div>
              <div className="w-40">
                <Select
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as 'all' | CollabRole)}
                >
                  <option value="all">All roles</option>
                  {COLLAB_ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {COLLAB_ROLE_META[r].label}
                    </option>
                  ))}
                </Select>
              </div>
            </>
          )}
        </div>

        <Button
          size="sm"
          onClick={() => {
            setNewRole(data.settings.defaultRole);
            setAddOpen(true);
          }}
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Add Member</span>
        </Button>
      </div>

      {viewMode === 'members' ? (
        filteredMembers.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No matching members"
            description="Adjust your search query or role filter to find collaborators in this workspace."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredMembers.map((member) => {
              const roleMeta = COLLAB_ROLE_META[member.role];
              const counts = memberTaskStats.get(member.id) ?? { assigned: 0, completed: 0 };
              const completionPct =
                counts.assigned === 0
                  ? 0
                  : Math.round((counts.completed / counts.assigned) * 100);
              const permsCount = (data.rolePermissions[member.role] ?? []).length;

              return (
                <article
                  key={member.id}
                  onClick={() => setSelectedMemberId(member.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMemberId(member.id);
                    }
                  }}
                  className="group flex flex-col justify-between rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-5 shadow-[var(--pf-shadow-sm)] transition-all hover:-translate-y-0.5 hover:border-[var(--pf-border-hover)] hover:shadow-[var(--pf-shadow-md)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-primary)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <CollabAvatar member={member} size="lg" showStatus />
                        <div className="min-w-0">
                          <h4 className="truncate font-display text-sm font-bold text-[var(--pf-text-primary)] group-hover:text-[var(--pf-primary-hover)]">
                            {member.name}
                          </h4>
                          <p className="truncate text-xs text-[var(--pf-text-secondary)]">
                            {member.title}
                          </p>
                          <p className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-[var(--pf-text-muted)]">
                            <Mail className="h-3 w-3 shrink-0" />
                            <span className="truncate">{member.email}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: roleMeta.bg,
                          color: roleMeta.ink,
                          borderColor: roleMeta.border,
                        }}
                      >
                        <Shield className="h-3 w-3" />
                        {roleMeta.label}
                      </span>
                      <span className="text-[11px] text-[var(--pf-text-muted)]">
                        {STATUS_LABEL[member.status]} · {permsCount} perms
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[var(--pf-border-default)] pt-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--pf-text-secondary)] tabular-nums">
                        {counts.assigned} assigned · {counts.completed} completed
                      </span>
                      <span className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
                        {completionPct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                      <div
                        className="h-full rounded-full bg-[var(--pf-primary)] transition-all duration-300"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <Card>
          <CardHeader className="border-b border-[var(--pf-border-default)] pb-4">
            <div>
              <CardTitle>Role Permissions Matrix</CardTitle>
              <CardDescription>
                Frontend-only permission preview for all 7 predefined roles in this workspace. Changes do not affect backend security yet.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--pf-border-medium)] bg-[var(--pf-bg-secondary)]">
                  <th className="px-4 py-3 font-semibold text-[var(--pf-text-primary)] w-64">
                    Permission
                  </th>
                  {COLLAB_ROLE_ORDER.map((role) => {
                    const meta = COLLAB_ROLE_META[role];
                    return (
                      <th key={role} className="px-2 py-3 text-center">
                        <span
                          className="inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
                          style={{ backgroundColor: meta.bg, color: meta.ink }}
                        >
                          {meta.shortLabel}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pf-border-default)]">
                {COLLAB_PERMISSIONS.map((perm) => (
                  <tr key={perm.key} className="hover:bg-[var(--ph-bg-subtle)]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--pf-text-primary)]">{perm.label}</p>
                      <p className="text-[11px] text-[var(--pf-text-muted)]">{perm.description}</p>
                    </td>
                    {COLLAB_ROLE_ORDER.map((role) => {
                      const enabled = (data.rolePermissions[role] ?? []).includes(perm.key);
                      const locked = role === 'owner' || perm.key === 'view_workspace';
                      return (
                        <td key={role} className="px-2 py-3 text-center">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => handleTogglePermission(role, perm.key)}
                            aria-label={`${perm.label} for ${COLLAB_ROLE_META[role].label}`}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                              enabled
                                ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                                : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] text-transparent hover:border-[var(--pf-border-hover)]'
                            } ${locked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Member Profile & Role Management Modal */}
      <Dialog
        open={Boolean(selectedMember)}
        onOpenChange={(open) => {
          if (!open) setSelectedMemberId(null);
        }}
      >
        {selectedMember && (
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start gap-3.5">
              <CollabAvatar member={selectedMember} size="lg" showStatus />
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate">{selectedMember.name}</DialogTitle>
                <DialogDescription className="mt-0.5">
                  {selectedMember.title} · {selectedMember.email}
                </DialogDescription>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="member-role-select"
                  className="block text-xs font-medium text-[var(--pf-text-secondary)]"
                >
                  Assigned Role
                </label>
                <Select
                  id="member-role-select"
                  value={selectedMember.role}
                  onChange={(e) =>
                    handleChangeRole(selectedMember, e.target.value as CollabRole)
                  }
                >
                  {COLLAB_ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {COLLAB_ROLE_META[r].label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="member-status-select"
                  className="block text-xs font-medium text-[var(--pf-text-secondary)]"
                >
                  Current Status
                </label>
                <Select
                  id="member-status-select"
                  value={selectedMember.status}
                  onChange={(e) =>
                    handleChangeStatus(selectedMember, e.target.value as CollabMemberStatus)
                  }
                >
                  <option value="online">Online</option>
                  <option value="away">Away</option>
                  <option value="busy">Busy</option>
                  <option value="offline">Offline</option>
                </Select>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] p-3.5">
              <p className="text-xs font-semibold text-[var(--pf-text-primary)]">
                {COLLAB_ROLE_META[selectedMember.role].label} Permissions Preview
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--pf-text-secondary)]">
                {COLLAB_ROLE_META[selectedMember.role].description}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {COLLAB_PERMISSIONS.map((perm) => {
                  const granted = (
                    data.rolePermissions[selectedMember.role] ?? []
                  ).includes(perm.key);
                  return (
                    <div
                      key={perm.key}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] ${
                        granted
                          ? 'bg-[var(--ph-mint-soft)]/70 text-[var(--ph-mint-ink)] font-medium'
                          : 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-muted)] line-through opacity-75'
                      }`}
                    >
                      <Check className={`h-3 w-3 shrink-0 ${granted ? '' : 'opacity-0'}`} />
                      <span className="truncate">{perm.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--pf-border-default)] pt-4">
              {!selectedMember.isCurrentUser ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveMember(selectedMember)}
                  className="text-[var(--ph-error-ink)] hover:bg-[var(--ph-error-soft)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove from workspace
                </Button>
              ) : (
                <span className="text-[11px] text-[var(--pf-text-muted)]">
                  Workspace owner account
                </span>
              )}
              <Button size="sm" onClick={() => setSelectedMemberId(null)}>
                Done
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Add Member Dialog (Frontend Preview) */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle>Add Member to Workspace</DialogTitle>
          <DialogDescription>
            Frontend preview only — adds a member to this Collab Workspace without sending real email invitations.
          </DialogDescription>
          <form onSubmit={handleAddMember} className="mt-4 space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="new-mem-name" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Full Name
              </label>
              <Input
                id="new-mem-name"
                required
                placeholder="e.g. Rohan Kulkarni"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new-mem-email" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Email Address
              </label>
              <Input
                id="new-mem-email"
                type="email"
                placeholder="rohan@team.local"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="new-mem-title" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                  Job Title
                </label>
                <Input
                  id="new-mem-title"
                  placeholder="QA Engineer"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="new-mem-role" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                  Initial Role
                </label>
                <Select
                  id="new-mem-role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as CollabRole)}
                >
                  {COLLAB_ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {COLLAB_ROLE_META[r].label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <UserPlus className="h-3.5 w-3.5" />
                Add to Workspace
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
