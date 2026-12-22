import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Link2,
  Paperclip,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatShortDate } from '../lib/date';
import { getProjectVisual } from '../lib/projectVisuals';
import { isSafeExternalUrl, normalizeExternalUrl } from '../lib/url';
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

export const NotesPage: React.FC = () => {
  const { dataSource, projects, notes, getProjectById, createNote, updateNote, deleteNote } =
    useWorkspace();
  const { getMeta } = useProjectMeta();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(notes[0]?.id ?? null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [projectId, setProjectId] = useState('');
  const [resourceLinks, setResourceLinks] = useState<{ label: string; url: string }[]>([]);
  const [attachmentNames, setAttachmentNames] = useState<string[]>([]);

  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [newAttachment, setNewAttachment] = useState('');
  const formRef = useRef<HTMLFormElement | null>(null);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (projectFilter === 'general' && n.projectId !== null) return false;
      if (projectFilter !== 'all' && projectFilter !== 'general' && n.projectId !== projectFilter) {
        return false;
      }
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, search, projectFilter]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  );

  useEffect(() => {
    if (!activeNote && filteredNotes.length > 0 && selectedNoteId !== 'new') {
      setSelectedNoteId(filteredNotes[0].id);
    }
  }, [activeNote, filteredNotes, selectedNoteId]);

  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setContent(activeNote.content);
      setProjectId(activeNote.projectId ?? '');
      setResourceLinks(activeNote.resourceLinks);
      setAttachmentNames(activeNote.attachmentNames);
    } else if (selectedNoteId === 'new') {
      setTitle('');
      setContent('');
      setProjectId('');
      setResourceLinks([]);
      setAttachmentNames([]);
    }
  }, [activeNote, selectedNoteId]);

  const handleNewNote = () => {
    setSelectedNoteId('new');
    setTitle('');
    setContent('');
    setProjectId(projectFilter !== 'all' && projectFilter !== 'general' ? projectFilter : '');
    setResourceLinks([]);
    setAttachmentNames([]);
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
      JSON.stringify(resourceLinks) !== JSON.stringify(activeNote.resourceLinks) ||
      JSON.stringify(attachmentNames) !== JSON.stringify(activeNote.attachmentNames)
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
      setSelectedNoteId(created.id);
      toast({ title: 'Note created', description: created.title, variant: 'success' });
    }
  }, [activeNote, title, content, projectId, resourceLinks, attachmentNames, updateNote, createNote, toast]);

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
    const deletedTitle = activeNote.title;
    deleteNote(activeNote.id);
    setSelectedNoteId(null);
    toast({ title: 'Note deleted', description: deletedTitle });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ph-text-primary)]">
            Notes &amp; Resources
          </h2>
          <p className="mt-1 text-sm text-[var(--ph-text-secondary)]">
            Capture specifications, architecture notes, reference links, and attachments.
          </p>
        </div>

        <Button size="md" onClick={handleNewNote}>
          <Plus className="h-4 w-4" />
          New Note
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Note Cards Column */}
        <Card className="flex flex-col lg:col-span-4">
          <div className="space-y-2.5 border-b border-[var(--ph-border)] p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ph-text-muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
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

            <div className="flex items-center justify-between pt-0.5 text-[11px] text-[var(--ph-text-muted)] tabular-nums">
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
                <p className="text-xs text-[var(--ph-text-muted)]">
                  No notes match the current filter.
                </p>
                {(search.trim() !== '' || projectFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setProjectFilter('all');
                    }}
                    className="text-xs font-medium text-[var(--ph-accent-text)] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              filteredNotes.map((note) => {
                const selected = selectedNoteId === note.id;
                const proj = getProjectById(note.projectId);
                const visual = proj
                  ? getProjectVisual(proj.category, proj.id)
                  : getProjectVisual('docs', note.id);

                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedNoteId(note.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--ph-accent)] shadow-[var(--ph-shadow-sm)]'
                        : 'border-[var(--ph-border)] bg-white hover:border-[var(--ph-border-hover)]'
                    }`}
                    style={{
                      backgroundColor: selected ? visual.surfaceTint : '#FFFFFF',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: visual.softBg, color: visual.inkColor }}
                      >
                        {proj?.name ?? 'General'}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--ph-text-muted)]">
                        {formatShortDate(note.updatedAt)}
                      </span>
                    </div>
                    <h4 className="mt-2 truncate font-display text-sm font-semibold text-[var(--ph-text-primary)]">
                      {note.title}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--ph-text-secondary)]">
                      {note.content || 'Empty note'}
                    </p>
                    {(note.resourceLinks.length > 0 || note.attachmentNames.length > 0) && (
                      <div className="mt-2 flex items-center gap-2 text-[10px] text-[var(--ph-text-muted)]">
                        {note.resourceLinks.length > 0 && (
                          <span>{note.resourceLinks.length} links</span>
                        )}
                        {note.attachmentNames.length > 0 && (
                          <span>· {note.attachmentNames.length} attachments</span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Note Editor */}
        <Card className="p-5 sm:p-6 lg:col-span-8">
          {selectedNoteId === null && notes.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No notes created yet"
              description="Capture architectural notes, meeting takeaways, and reference links."
              action={
                <Button size="sm" onClick={handleNewNote}>
                  <Plus className="h-3.5 w-3.5" />
                  Create first note
                </Button>
              }
            />
          ) : (
            <form ref={formRef} onSubmit={handleSave} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ph-border)] pb-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-semibold text-[var(--ph-text-primary)]">
                    {activeNote ? 'Active Note' : 'New Draft'}
                  </span>
                  <span className="text-[var(--ph-text-muted)]">·</span>
                  <span className="text-[var(--ph-text-secondary)]">
                    {activeNote
                      ? `Updated ${formatShortDate(activeNote.updatedAt)}`
                      : 'Not saved yet'}
                  </span>
                  {isDirty && (
                    <span className="rounded-md bg-[var(--ph-warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[#9B6218]">
                      Unsaved changes
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline text-[11px] text-[var(--ph-text-muted)]">
                    ⌘S / Ctrl+S to save
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ph-text-muted)] tabular-nums">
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
              <div className="space-y-3 rounded-xl border border-[var(--ph-border)] bg-[#F5FAFF] p-4">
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
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ph-border)] bg-white px-3 py-2 text-xs"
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
                            <span className="inline-flex min-w-0 items-center gap-1.5 text-[var(--ph-text-muted)]">
                              <span className="truncate">{link.label}</span>
                              <span className="shrink-0 rounded bg-[var(--ph-error-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[#B53D3D]">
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
                            className="text-[var(--ph-text-muted)] hover:text-[#B53D3D] cursor-pointer"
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
                    className="h-8 bg-white text-xs sm:col-span-4"
                  />
                  <Input
                    placeholder="https://..."
                    value={newLinkUrl}
                    onChange={(e) => {
                      setNewLinkUrl(e.target.value);
                      if (linkError) setLinkError(null);
                    }}
                    aria-invalid={Boolean(linkError)}
                    className="h-8 bg-white text-xs sm:col-span-6"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddLink}
                    className="bg-white sm:col-span-2"
                  >
                    Add link
                  </Button>
                </div>
                {linkError && (
                  <p role="alert" className="text-[11px] font-medium text-[#B53D3D]">
                    {linkError}
                  </p>
                )}
              </div>

              {/* Attachment Metadata */}
              <div className="space-y-3 rounded-xl border border-[var(--ph-border)] bg-[#FAF8FF] p-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ph-lavender-ink)]">
                  <Paperclip className="h-3.5 w-3.5" />
                  Attachment Metadata ({attachmentNames.length})
                </span>

                {attachmentNames.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {attachmentNames.map((file, idx) => (
                      <Badge key={`${file}-${idx}`} variant="neutral" className="gap-1.5 bg-white py-1">
                        <span className="font-mono">{file}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachmentNames((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${file}`}
                          className="text-[var(--ph-text-muted)] hover:text-[#B53D3D] cursor-pointer"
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
                    className="h-8 bg-white text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddAttachment}
                    className="bg-white"
                  >
                    Attach ref
                  </Button>
                </div>
                {dataSource === 'supabase' && (
                  <p className="text-[11px] text-[var(--ph-text-muted)]">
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
                    className="text-[#B53D3D]"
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
