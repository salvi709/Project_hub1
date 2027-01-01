import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Link2,
  Paperclip,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatShortDate } from '../lib/date';
import { getProjectVisual } from '../lib/projectVisuals';
import {
  safeReadJson,
  safeReadSessionJson,
  safeWriteJson,
  safeWriteSessionJson,
} from '../lib/storage';
import { isSafeExternalUrl, normalizeExternalUrl } from '../lib/url';
import type { WorkspaceNote } from '../types/domain';
import { useAuth } from '../features/auth/AuthContext';
import { GUEST_PINNED_NOTES_KEY } from '../features/auth/guestMode';
import { useProjectMeta } from '../features/projects/projectMetaStore';
import { useWorkspace } from '../features/workspace/WorkspaceContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { useToast } from '../components/ui/ToastProvider';

const PINNED_NOTES_STORAGE_KEY = 'projectflow-pinned-notes-v1';

type NoteCategoryTab = 'all' | 'pinned' | 'personal' | 'collab' | 'general';

const CATEGORY_TABS: { id: NoteCategoryTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'personal', label: 'Personal' },
  { id: 'collab', label: 'Collab' },
  { id: 'general', label: 'General' },
];

function readPinnedIds(isGuest: boolean): string[] {
  const result = isGuest
    ? safeReadSessionJson<string[]>(GUEST_PINNED_NOTES_KEY)
    : safeReadJson<string[]>(PINNED_NOTES_STORAGE_KEY);
  return Array.isArray(result.value) ? result.value : [];
}

function writePinnedIds(ids: string[], isGuest: boolean): void {
  if (isGuest) {
    safeWriteSessionJson(GUEST_PINNED_NOTES_KEY, ids);
  } else {
    safeWriteJson(PINNED_NOTES_STORAGE_KEY, ids);
  }
}

function areLinksEqual(
  a: { label: string; url: string }[],
  b: { label: string; url: string }[]
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].label !== b[i].label || a[i].url !== b[i].url) return false;
  }
  return true;
}

function areStringsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export const NotesPage: React.FC = () => {
  const { isGuestMode } = useAuth();
  const { dataSource, projects, notes, getProjectById, createNote, updateNote, deleteNote } =
    useWorkspace();
  const { getMeta } = useProjectMeta();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [categoryTab, setCategoryTab] = useState<NoteCategoryTab>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => readPinnedIds(isGuestMode));

  const initialNote = notes[0] ?? null;
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(initialNote?.id ?? null);
  const [title, setTitle] = useState(initialNote?.title ?? '');
  const [content, setContent] = useState(initialNote?.content ?? '');
  const [projectId, setProjectId] = useState(initialNote?.projectId ?? '');
  const [resourceLinks, setResourceLinks] = useState<{ label: string; url: string }[]>(
    initialNote?.resourceLinks ?? []
  );
  const [attachmentNames, setAttachmentNames] = useState<string[]>(
    initialNote?.attachmentNames ?? []
  );

  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [newAttachment, setNewAttachment] = useState('');
  const formRef = useRef<HTMLFormElement | null>(null);

  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const togglePin = useCallback(
    (noteId: string) => {
      setPinnedIds((prev) => {
        const exists = prev.includes(noteId);
        const next = exists ? prev.filter((id) => id !== noteId) : [noteId, ...prev];
        writePinnedIds(next, isGuestMode);
        return next;
      });
    },
    [isGuestMode]
  );

  const filteredNotes = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const matches = notes.filter((n) => {
      if (categoryTab === 'pinned' && !pinnedSet.has(n.id)) return false;
      if (categoryTab === 'general' && n.projectId !== null) return false;
      if (categoryTab === 'personal' || categoryTab === 'collab') {
        const proj = getProjectById(n.projectId);
        if (!proj || getMeta(proj).projectType !== categoryTab) return false;
      }

      if (projectFilter === 'general' && n.projectId !== null) return false;
      if (projectFilter !== 'all' && projectFilter !== 'general' && n.projectId !== projectFilter) {
        return false;
      }

      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q) &&
        !n.resourceLinks.some((l) => l.label.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });

    // Surface pinned notes first, preserving recent order within each group
    return matches.sort((a, b) => {
      const aPin = pinnedSet.has(a.id) ? 1 : 0;
      const bPin = pinnedSet.has(b.id) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [notes, deferredSearch, categoryTab, pinnedSet, projectFilter, getProjectById, getMeta]);

  const loadNoteIntoEditor = useCallback((note: WorkspaceNote | null, nextId: string | null) => {
    setSelectedNoteId(nextId);
    setLinkError(null);
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setProjectId(note.projectId ?? '');
      setResourceLinks(note.resourceLinks);
      setAttachmentNames(note.attachmentNames);
    } else {
      setTitle('');
      setContent('');
      setProjectId('');
      setResourceLinks([]);
      setAttachmentNames([]);
    }
  }, []);

  const effectiveSelectedId = useMemo(() => {
    if (selectedNoteId === 'new') return 'new';
    if (selectedNoteId && notes.some((n) => n.id === selectedNoteId)) return selectedNoteId;
    return filteredNotes[0]?.id ?? null;
  }, [selectedNoteId, notes, filteredNotes]);

  const activeNote = useMemo(
    () =>
      effectiveSelectedId && effectiveSelectedId !== 'new'
        ? notes.find((n) => n.id === effectiveSelectedId) ?? null
        : null,
    [notes, effectiveSelectedId]
  );

  const handleSelectNote = (note: WorkspaceNote) => {
    loadNoteIntoEditor(note, note.id);
  };

  const handleNewNote = () => {
    setSelectedNoteId('new');
    setTitle('');
    setContent('');
    setProjectId(projectFilter !== 'all' && projectFilter !== 'general' ? projectFilter : '');
    setResourceLinks([]);
    setAttachmentNames([]);
    setLinkError(null);
  };

  const handleAddLink = () => {
    setLinkError(null);
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) {
      setLinkError('Enter both a label and a URL.');
      return;
    }
    const { url, error } = normalizeExternalUrl(newLinkUrl);
    if (!url || error) {
      setLinkError(error ?? 'Only http:// and https:// URLs are allowed.');
      toast({
        title: 'Invalid resource URL',
        description: error ?? 'Only http:// and https:// URLs are allowed.',
        variant: 'error',
      });
      return;
    }
    setResourceLinks((prev) => [...prev, { label: newLinkLabel.trim(), url }]);
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const handleAddAttachment = () => {
    if (!newAttachment.trim()) return;
    setAttachmentNames((prev) => [...prev, newAttachment.trim()]);
    setNewAttachment('');
  };

  const isDirty = useMemo(() => {
    if (!activeNote) {
      return Boolean(
        title.trim() ||
          content.trim() ||
          projectId ||
          resourceLinks.length > 0 ||
          attachmentNames.length > 0
      );
    }
    return (
      title !== activeNote.title ||
      content !== activeNote.content ||
      projectId !== (activeNote.projectId ?? '') ||
      !areLinksEqual(resourceLinks, activeNote.resourceLinks) ||
      !areStringsEqual(attachmentNames, activeNote.attachmentNames)
    );
  }, [activeNote, title, content, projectId, resourceLinks, attachmentNames]);

  const handleSaveNote = useCallback(() => {
    if (!title.trim()) return;

    if (activeNote) {
      updateNote(activeNote.id, {
        title,
        content,
        projectId: projectId || null,
        resourceLinks,
        attachmentNames,
      });
      toast({ title: 'Note saved', description: title.trim(), variant: 'success' });
    } else {
      const created = createNote({
        title,
        content,
        projectId: projectId || null,
        resourceLinks,
        attachmentNames,
      });
      loadNoteIntoEditor(created, created.id);
      toast({ title: 'Note created', description: created.title, variant: 'success' });
    }
  }, [
    activeNote,
    title,
    content,
    projectId,
    resourceLinks,
    attachmentNames,
    updateNote,
    createNote,
    loadNoteIntoEditor,
    toast,
  ]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    handleSaveNote();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (title.trim()) {
          handleSaveNote();
        } else {
          formRef.current?.reportValidity();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveNote, title]);

  const handleDelete = () => {
    if (!activeNote) return;
    const deletedId = activeNote.id;
    const deletedTitle = activeNote.title;
    deleteNote(deletedId);
    setPinnedIds((prev) => {
      if (!prev.includes(deletedId)) return prev;
      const next = prev.filter((id) => id !== deletedId);
      writePinnedIds(next, isGuestMode);
      return next;
    });
    const fallback = notes.find((n) => n.id !== deletedId) ?? null;
    loadNoteIntoEditor(fallback, fallback?.id ?? null);
    toast({ title: 'Note deleted', description: deletedTitle });
  };

  const pinnedCount = useMemo(
    () => notes.filter((n) => pinnedSet.has(n.id)).length,
    [notes, pinnedSet]
  );

  const isActivePinned = activeNote ? pinnedSet.has(activeNote.id) : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--pf-text-primary)]">
            Notes &amp; Resources
          </h2>
          <p className="mt-1 text-sm text-[var(--pf-text-secondary)]">
            Specs, notes, and saved reference links.
          </p>
        </div>

        <Button size="md" onClick={handleNewNote}>
          <Plus className="h-4 w-4" />
          New Note
        </Button>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((tab) => {
          const active = categoryTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)] font-semibold'
                  : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)] hover:border-[var(--pf-border-hover)] hover:text-[var(--pf-text-primary)]'
              }`}
            >
              {tab.id === 'pinned' && <Pin className="h-3 w-3" />}
              <span>{tab.label}</span>
              {tab.id === 'pinned' && pinnedCount > 0 && (
                <span className="font-mono text-[10px] tabular-nums">{pinnedCount}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Note Cards Column */}
        <Card className="flex flex-col lg:col-span-4">
          <div className="space-y-2.5 border-b border-[var(--pf-border-default)] p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes & links..."
                className="pl-8"
              />
            </div>

            <Select
              aria-label="Filter notes by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="all">All projects</option>
              <option value="general">General Notes</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{getMeta(p).projectType === 'collab' ? 'Collab' : 'Personal'}] {p.name}
                </option>
              ))}
            </Select>

            <div className="flex items-center justify-between pt-0.5 text-[11px] text-[var(--pf-text-muted)] tabular-nums">
              <span>{filteredNotes.length} notes shown</span>
              <span>
                {notes.reduce((sum, n) => sum + n.resourceLinks.length, 0)} links ·{' '}
                {notes.reduce((sum, n) => sum + n.attachmentNames.length, 0)} refs
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3 max-h-[580px]">
            {filteredNotes.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-xs text-[var(--pf-text-muted)]">
                  No notes match the current filter.
                </p>
                {(search.trim() !== '' || projectFilter !== 'all' || categoryTab !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setProjectFilter('all');
                      setCategoryTab('all');
                    }}
                    className="text-xs font-medium text-[var(--pf-primary)] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              filteredNotes.map((note) => {
                const selected = effectiveSelectedId === note.id;
                const isPinned = pinnedSet.has(note.id);
                const proj = getProjectById(note.projectId);
                const visual = proj
                  ? getProjectVisual(proj.category, proj.id)
                  : getProjectVisual('docs', note.id);

                return (
                  <div
                    key={note.id}
                    className={`group relative rounded-xl border transition-all ${
                      selected
                        ? 'border-[var(--pf-primary)] shadow-[var(--pf-shadow-sm)]'
                        : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:border-[var(--pf-border-hover)]'
                    }`}
                    style={{
                      backgroundColor: selected ? visual.surfaceTint : '#FFFFFF',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectNote(note)}
                      className="w-full p-3.5 pr-9 text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: visual.softBg, color: visual.inkColor }}
                        >
                          {proj?.name ?? 'General'}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--pf-text-muted)]">
                          {formatShortDate(note.updatedAt)}
                        </span>
                      </div>
                      <h4 className="mt-2 truncate font-display text-sm font-semibold text-[var(--pf-text-primary)]">
                        {note.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--pf-text-secondary)]">
                        {note.content || 'Empty note'}
                      </p>
                      {(note.resourceLinks.length > 0 || note.attachmentNames.length > 0) && (
                        <div className="mt-2 flex items-center gap-2 text-[10px] text-[var(--pf-text-muted)]">
                          {note.resourceLinks.length > 0 && (
                            <span>{note.resourceLinks.length} links</span>
                          )}
                          {note.attachmentNames.length > 0 && (
                            <span>· {note.attachmentNames.length} attachments</span>
                          )}
                        </div>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePin(note.id)}
                      aria-label={isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                      className={`absolute right-2.5 top-3 rounded-md p-1 transition-colors cursor-pointer ${
                        isPinned
                          ? 'text-[var(--pf-primary-hover)] bg-[var(--pf-bg-selected)]'
                          : 'text-[var(--pf-text-muted)] opacity-0 group-hover:opacity-100 hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)]'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Note Editor */}
        <Card className="p-5 sm:p-6 lg:col-span-8">
          {effectiveSelectedId === null && notes.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No notes yet."
              description="Create your first note or save a link."
              action={
                <Button size="sm" onClick={handleNewNote}>
                  <Plus className="h-3.5 w-3.5" />
                  Create first note
                </Button>
              }
            />
          ) : (
            <form ref={formRef} onSubmit={handleSave} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pf-border-default)] pb-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-semibold text-[var(--pf-text-primary)]">
                    {activeNote ? 'Active Note' : 'New Draft'}
                  </span>
                  <span className="text-[var(--pf-text-muted)]">·</span>
                  <span className="text-[var(--pf-text-secondary)]">
                    {activeNote
                      ? `Updated ${formatShortDate(activeNote.updatedAt)}`
                      : 'Not saved yet'}
                  </span>
                  {isDirty && (
                    <span className="rounded-md bg-[var(--ph-warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[#262626]">
                      Unsaved changes
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {activeNote && (
                    <button
                      type="button"
                      onClick={() => togglePin(activeNote.id)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        isActivePinned
                          ? 'bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                          : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)]'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                      <span>{isActivePinned ? 'Pinned' : 'Pin'}</span>
                    </button>
                  )}
                  <span className="hidden sm:inline text-[11px] text-[var(--pf-text-muted)]">
                    ⌘S / Ctrl+S to save
                  </span>
                  <span className="font-mono text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                    {content.trim() ? content.trim().split(/\s+/).length : 0} words
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1">
                  <Input
                    required
                    placeholder="Note title..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="font-display text-base font-semibold"
                  />
                </div>
                <div className="w-full sm:w-48">
                  <Select
                    aria-label="Associate project"
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                  >
                    <option value="">General Notes</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write specifications, research notes, or action items..."
                className="min-h-[210px] leading-relaxed"
              />

              {/* Resource Links */}
              <div className="space-y-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] p-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ph-sky-ink)]">
                  <Link2 className="h-3.5 w-3.5" />
                  Resource Links ({resourceLinks.length})
                </span>

                {resourceLinks.length > 0 && (
                  <div className="space-y-1.5">
                    {resourceLinks.map((link, idx) => {
                      const safe = isSafeExternalUrl(link.url);
                      return (
                        <div
                          key={`${link.url}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-3 py-2 text-xs"
                        >
                          {safe ? (
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[var(--ph-sky-ink)] hover:underline"
                            >
                              <span className="truncate">{link.label}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          ) : (
                            <span className="inline-flex min-w-0 items-center gap-1.5 text-[var(--pf-text-muted)]">
                              <span className="truncate">{link.label}</span>
                              <span className="shrink-0 rounded bg-[var(--ph-error-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--pf-text-heading)]">
                                Unsupported URL scheme
                              </span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setResourceLinks((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove link"
                            className="text-[var(--pf-text-muted)] hover:text-[var(--pf-text-heading)] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <Input
                    placeholder="Link label (e.g., API Spec)"
                    value={newLinkLabel}
                    onChange={(e) => {
                      setNewLinkLabel(e.target.value);
                      if (linkError) setLinkError(null);
                    }}
                    className="h-8 bg-[var(--pf-bg-elevated)] text-xs sm:col-span-4"
                  />
                  <Input
                    placeholder="https://..."
                    value={newLinkUrl}
                    onChange={(e) => {
                      setNewLinkUrl(e.target.value);
                      if (linkError) setLinkError(null);
                    }}
                    aria-invalid={Boolean(linkError)}
                    className="h-8 bg-[var(--pf-bg-elevated)] text-xs sm:col-span-6"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddLink}
                    className="bg-[var(--pf-bg-elevated)] sm:col-span-2"
                  >
                    Add link
                  </Button>
                </div>
                {linkError && (
                  <p role="alert" className="text-[11px] font-medium text-[var(--pf-text-heading)]">
                    {linkError}
                  </p>
                )}
              </div>

              {/* Attachment Metadata */}
              <div className="space-y-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] p-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--pf-text-primary)]">
                  <Paperclip className="h-3.5 w-3.5" />
                  Attachment Metadata ({attachmentNames.length})
                </span>

                {attachmentNames.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {attachmentNames.map((file, idx) => (
                      <Badge key={`${file}-${idx}`} variant="neutral" className="gap-1.5 bg-[var(--pf-bg-elevated)] py-1">
                        <span className="font-mono">{file}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachmentNames((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${file}`}
                          className="text-[var(--pf-text-muted)] hover:text-[var(--pf-text-heading)] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <Input
                    placeholder="Reference filename (e.g., architecture-v1.pdf)"
                    value={newAttachment}
                    onChange={(e) => setNewAttachment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddAttachment();
                      }
                    }}
                    className="h-8 bg-[var(--pf-bg-elevated)] text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddAttachment}
                    className="bg-[var(--pf-bg-elevated)]"
                  >
                    Attach ref
                  </Button>
                </div>
                {dataSource === 'supabase' && (
                  <p className="text-[11px] text-[var(--pf-text-muted)]">
                    Cloud file uploads are planned for a later phase; notes and resource links save directly to Supabase.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                {activeNote ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDelete}
                    className="text-[var(--pf-text-heading)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete note
                  </Button>
                ) : (
                  <span />
                )}

                <Button type="submit" size="md">
                  {activeNote ? 'Save note' : 'Create note'}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
