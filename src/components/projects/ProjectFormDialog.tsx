import React, { useEffect, useState } from 'react';
import { Plus, User, Users, X } from 'lucide-react';
import type { PriorityLevel, ProjectStatus } from '../../types/database';
import type { WorkspaceProject } from '../../types/domain';
import { offsetISODate, toISODate } from '../../lib/date';
import { MOCK_IMPORTABLE_REPOS } from '../../features/github/mockGitHubData';
import {
  type ProjectCollaborator,
  type ProjectType,
  useProjectMeta,
} from '../../features/projects/projectMetaStore';
import { useWorkspace } from '../../features/workspace/WorkspaceContext';
import { Button } from '../ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { useToast } from '../ui/ToastProvider';

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: WorkspaceProject | null;
  defaultProjectType?: ProjectType;
  onSaved?: (project: WorkspaceProject, projectType: ProjectType) => void;
}

export const ProjectFormDialog: React.FC<ProjectFormDialogProps> = ({
  open,
  onOpenChange,
  project,
  defaultProjectType = 'personal',
  onSaved,
}) => {
  const { createProject, updateProject } = useWorkspace();
  const { getMeta, saveMeta } = useProjectMeta();
  const { toast } = useToast();

  const [projectType, setProjectType] = useState<ProjectType>(defaultProjectType);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Web App');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [startDate, setStartDate] = useState(toISODate(new Date()));
  const [targetDate, setTargetDate] = useState(offsetISODate(14));
  const [githubRepo, setGithubRepo] = useState('');

  // Collaborators state (Collab projects only)
  const [collaborators, setCollaborators] = useState<ProjectCollaborator[]>([]);
  const [collabName, setCollabName] = useState('');
  const [collabEmail, setCollabEmail] = useState('');
  const [collabRole, setCollabRole] = useState('Contributor');

  useEffect(() => {
    if (!open) return;
    if (project) {
      const meta = getMeta(project);
      setProjectType(meta.projectType);
      setName(project.name);
      setDescription(project.description);
      setCategory(project.category);
      setStatus(project.status);
      setPriority(project.priority);
      setStartDate(meta.startDate || toISODate(new Date(project.createdAt)));
      setTargetDate(project.targetDate);
      setGithubRepo(project.githubRepo ?? '');
      setCollaborators(meta.collaborators);
    } else {
      setProjectType(defaultProjectType);
      setName('');
      setDescription('');
      setCategory('Web App');
      setStatus('active');
      setPriority('medium');
      setStartDate(toISODate(new Date()));
      setTargetDate(offsetISODate(14));
      setGithubRepo('');
      setCollaborators([]);
    }
    setCollabName('');
    setCollabEmail('');
    setCollabRole('Contributor');
  }, [open, project, defaultProjectType, getMeta]);

  const handleAddCollaborator = () => {
    const cleanName = collabName.trim();
    if (!cleanName) return;
    setCollaborators((prev) => [
      ...prev,
      {
        id: `collab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        email: collabEmail.trim() || undefined,
        role: collabRole.trim() || 'Contributor',
      },
    ]);
    setCollabName('');
    setCollabEmail('');
    setCollabRole('Contributor');
  };

  const handleRemoveCollaborator = (id: string) => {
    setCollaborators((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const finalCollaborators = projectType === 'collab' ? collaborators : [];

    if (project) {
      updateProject(project.id, {
        name,
        description,
        category,
        status,
        priority,
        targetDate,
        githubRepo,
      });
      const existingMeta = getMeta(project);
      saveMeta(project.id, {
        projectType,
        startDate,
        collaborators: finalCollaborators,
        source: existingMeta.source ?? 'manual',
      });
      toast({
        title: 'Project updated',
        description: `${name.trim()} saved in ${
          projectType === 'personal' ? 'Personal Projects' : 'Collab Projects'
        }.`,
        variant: 'success',
      });
      onSaved?.({ ...project, name: name.trim(), targetDate, githubRepo }, projectType);
      onOpenChange(false);
    } else {
      const created = createProject({
        name,
        description,
        category,
        status,
        priority,
        targetDate,
        githubRepo,
      });
      saveMeta(created.id, {
        projectType,
        startDate,
        collaborators: finalCollaborators,
        source: 'manual',
      });
      toast({
        title:
          projectType === 'personal' ? 'Personal project created' : 'Collab project created',
        description: `${created.name} added to ${
          projectType === 'personal' ? 'Personal Projects' : 'Collab Projects'
        }.`,
        variant: 'success',
      });
      onSaved?.(created, projectType);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogTitle>{project ? 'Edit Project' : 'Create Project'}</DialogTitle>
        <DialogDescription>
          {project
            ? 'Update project details, category assignment, dates, and optional repository link.'
            : 'Choose Personal or Collab, then fill in the project details below.'}
        </DialogDescription>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Strictly Two Project Type Options */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--pf-text-secondary)]">
              Project type
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Project type">
              <button
                type="button"
                role="radio"
                aria-checked={projectType === 'personal'}
                onClick={() => setProjectType('personal')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  projectType === 'personal'
                    ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)]/55 ring-1 ring-[var(--pf-primary)]'
                    : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)] hover:bg-[var(--ph-bg-subtle)]'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    projectType === 'personal'
                      ? 'bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)]'
                      : 'bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                  }`}
                >
                  <User className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                    Personal
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-[var(--pf-text-secondary)]">
                    Owned and managed individually by you.
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={projectType === 'collab'}
                onClick={() => setProjectType('collab')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  projectType === 'collab'
                    ? 'border-[var(--ph-sky-solid)] bg-[var(--ph-sky-soft)]/70 ring-1 ring-[var(--ph-sky-solid)]'
                    : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)] hover:bg-[var(--ph-bg-subtle)]'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    projectType === 'collab'
                      ? 'bg-[var(--ph-sky-solid)] text-white'
                      : 'bg-[var(--ph-sky-soft)] text-[var(--ph-sky-ink)]'
                  }`}
                >
                  <Users className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                    Collab
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-[var(--pf-text-secondary)]">
                    Shared work with friends or teammates.
                  </span>
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="project-name" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
              Project name
            </label>
            <Input
              id="project-name"
              required
              placeholder={
                projectType === 'personal'
                  ? 'e.g., Portfolio Website Redesign'
                  : 'e.g., Campus Hackathon App'
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="project-desc" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
              Description
            </label>
            <Textarea
              id="project-desc"
              placeholder="Concise summary of goals and scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[72px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="project-category" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
                Category
              </label>
              <Input
                id="project-category"
                placeholder="Web App, Backend..."
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="project-start" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
                Start date
              </label>
              <Input
                id="project-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="project-target" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
                Deadline
              </label>
              <Input
                id="project-target"
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="project-status" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
                Status
              </label>
              <Select
                id="project-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="project-priority" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
                Priority
              </label>
              <Select
                id="project-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
          </div>

          {/* Collaborators / Team Members (Collab only) */}
          {projectType === 'collab' && (
            <div className="space-y-3 rounded-xl border border-[var(--ph-sky-border)] bg-[var(--pf-bg-subtle)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ph-sky-ink)]">
                  <Users className="h-3.5 w-3.5" />
                  Collaborators / Team Members ({collaborators.length})
                </span>
                <span className="text-[10px] text-[var(--pf-text-muted)]">
                  Stored locally in UI preview
                </span>
              </div>

              {collaborators.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {collaborators.map((member) => (
                    <span
                      key={member.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-2.5 py-1 text-xs text-[var(--pf-text-primary)]"
                    >
                      <span className="font-medium">{member.name}</span>
                      <span className="text-[10px] text-[var(--pf-text-muted)]">
                        · {member.role}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCollaborator(member.id)}
                        aria-label={`Remove ${member.name}`}
                        className="rounded p-0.5 text-[var(--pf-text-muted)] hover:text-[var(--ph-error-ink)] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <Input
                  placeholder="Member name"
                  value={collabName}
                  onChange={(e) => setCollabName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCollaborator();
                    }
                  }}
                  className="h-8 bg-[var(--pf-bg-elevated)] text-xs sm:col-span-4"
                />
                <Input
                  placeholder="Email (optional)"
                  type="email"
                  value={collabEmail}
                  onChange={(e) => setCollabEmail(e.target.value)}
                  className="h-8 bg-[var(--pf-bg-elevated)] text-xs sm:col-span-4"
                />
                <Input
                  placeholder="Role"
                  value={collabRole}
                  onChange={(e) => setCollabRole(e.target.value)}
                  className="h-8 bg-[var(--pf-bg-elevated)] text-xs sm:col-span-2"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddCollaborator}
                  disabled={!collabName.trim()}
                  className="h-8 bg-[var(--pf-bg-elevated)] sm:col-span-2"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="project-repo" className="block text-xs font-medium text-[var(--pf-text-secondary)]">
              GitHub repository association (optional)
            </label>
            <Input
              id="project-repo"
              list="preview-github-repos"
              placeholder="owner/repository"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
            />
            <datalist id="preview-github-repos">
              {MOCK_IMPORTABLE_REPOS.map((r) => (
                <option key={r.id} value={r.fullName} />
              ))}
            </datalist>
            <p className="text-[11px] text-[var(--pf-text-muted)]">
              Connect GitHub later for automatic branch, PR, and commit syncing.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              {project
                ? 'Save changes'
                : projectType === 'personal'
                ? 'Create Personal Project'
                : 'Create Collab Project'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
