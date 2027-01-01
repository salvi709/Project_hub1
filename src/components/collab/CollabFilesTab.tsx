import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Download,
  Edit3,
  Eye,
  File as FileGenericIcon,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  List,
  Presentation,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { createActivityEvent } from '../../features/collab/collabStore';
import {
  COLLAB_FOLDERS,
  type CollabFile,
  type CollabFileKind,
  type CollabFolderName,
  type CollabWorkspaceData,
} from '../../features/collab/types';
import { Button } from '../ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useToast } from '../ui/ToastProvider';
import { CollabAvatar } from './CollabAvatar';

interface CollabFilesTabProps {
  data: CollabWorkspaceData;
  updateWorkspace: (updater: (prev: CollabWorkspaceData) => CollabWorkspaceData) => void;
}

interface PendingUpload {
  id: string;
  name: string;
  kind: CollabFileKind;
  sizeLabel: string;
  sizeBytes: number;
  folder: CollabFolderName;
  progress: number;
}

const FILE_KIND_META: Record<
  CollabFileKind,
  {
    label: string;
    bg: string;
    ink: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pdf: { label: 'PDF', bg: '#F5F5F5', ink: '#404040', Icon: FileText },
  doc: { label: 'Document', bg: '#F5F5F5', ink: '#262626', Icon: FileText },
  ppt: { label: 'Slides', bg: '#F5F5F5', ink: '#111111', Icon: Presentation },
  excel: { label: 'Spreadsheet', bg: '#F5F5F5', ink: '#111111', Icon: FileSpreadsheet },
  image: { label: 'Image', bg: '#F5F5F5', ink: '#262626', Icon: ImageIcon },
  archive: { label: 'Archive', bg: '#F5F5F5', ink: '#262626', Icon: Archive },
  other: { label: 'Other', bg: '#F5F5F5', ink: '#404040', Icon: FileGenericIcon },
};

const FILE_KIND_FILTERS: { value: 'all' | CollabFileKind; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'pdf', label: 'PDF' },
  { value: 'doc', label: 'DOC / DOCX' },
  { value: 'ppt', label: 'PPT / PPTX' },
  { value: 'excel', label: 'Excel / CSV' },
  { value: 'image', label: 'Images' },
  { value: 'archive', label: 'ZIP / Archives' },
  { value: 'other', label: 'Other' },
];

function inferFileKind(fileName: string): CollabFileKind {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx', 'rtf', 'txt', 'md'].includes(ext)) return 'doc';
  if (['ppt', 'pptx', 'key'].includes(ext)) return 'ppt';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'excel';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'image';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive';
  return 'other';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const CollabFilesTab: React.FC<CollabFilesTabProps> = ({ data, updateWorkspace }) => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadIntervalsRef = useRef<number[]>([]);

  const currentUser = data.members.find((m) => m.isCurrentUser) ?? data.members[0];

  const [selectedFolder, setSelectedFolder] = useState<'all' | CollabFolderName>('all');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | CollabFileKind>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isDragging, setIsDragging] = useState(false);

  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const [uploadTargetFolder, setUploadTargetFolder] = useState<CollabFolderName>('Project Documents');

  const [previewFile, setPreviewFile] = useState<CollabFile | null>(null);
  const [renameFile, setRenameFile] = useState<CollabFile | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CollabFile | null>(null);

  useEffect(() => {
    const intervals = uploadIntervalsRef.current;
    return () => {
      intervals.forEach((id) => window.clearInterval(id));
    };
  }, []);

  const membersById = useMemo(
    () => new Map(data.members.map((m) => [m.id, m])),
    [data.members]
  );

  const folderCounts = useMemo(() => {
    const map = new Map<CollabFolderName, number>();
    COLLAB_FOLDERS.forEach((f) => map.set(f, 0));
    data.files.forEach((file) => {
      map.set(file.folder, (map.get(file.folder) ?? 0) + 1);
    });
    return map;
  }, [data.files]);

  const totalBytes = useMemo(
    () => data.files.reduce((sum, f) => sum + (f.sizeBytes || 0), 0),
    [data.files]
  );

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.files.filter((file) => {
      if (selectedFolder !== 'all' && file.folder !== selectedFolder) return false;
      if (kindFilter !== 'all' && file.kind !== kindFilter) return false;
      if (q) {
        const uploaderName = membersById.get(file.uploadedById)?.name.toLowerCase() ?? '';
        if (
          !file.name.toLowerCase().includes(q) &&
          !file.folder.toLowerCase().includes(q) &&
          !uploaderName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [data.files, selectedFolder, kindFilter, search, membersById]);

  const simulateFileUpload = (fileList: FileList | File[]) => {
    const filesArray = Array.from(fileList);
    if (filesArray.length === 0) return;

    const targetFolder: CollabFolderName =
      selectedFolder !== 'all' ? selectedFolder : uploadTargetFolder;

    filesArray.forEach((rawFile) => {
      const id = `upl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const kind = inferFileKind(rawFile.name);
      const sizeBytes = Math.max(rawFile.size, 1024);
      const sizeLabel = formatBytes(sizeBytes);

      const pending: PendingUpload = {
        id,
        name: rawFile.name,
        kind,
        sizeLabel,
        sizeBytes,
        folder: targetFolder,
        progress: 12,
      };

      setUploads((prev) => [pending, ...prev]);

      let progress = 12;
      const intervalId = window.setInterval(() => {
        progress = Math.min(100, progress + 22 + Math.floor(Math.random() * 14));
        if (progress >= 100) {
          window.clearInterval(intervalId);
          uploadIntervalsRef.current = uploadIntervalsRef.current.filter((i) => i !== intervalId);
          setUploads((prev) => prev.filter((u) => u.id !== id));

          const uploadedRecord: CollabFile = {
            id: `cfile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: pending.name,
            kind: pending.kind,
            sizeLabel: pending.sizeLabel,
            sizeBytes: pending.sizeBytes,
            folder: pending.folder,
            uploadedById: currentUser?.id ?? 'owner',
            uploadedAt: new Date().toISOString().slice(0, 10),
            description: 'Temporary frontend preview metadata (no cloud binary stored).',
          };

          updateWorkspace((prev) => ({
            ...prev,
            files: [uploadedRecord, ...prev.files],
            activity: [
              createActivityEvent(
                'file_uploaded',
                currentUser?.id ?? 'owner',
                currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
                `uploaded to ${pending.folder}`,
                pending.name
              ),
              ...prev.activity,
            ].slice(0, 60),
          }));

          toast({
            title: 'File added (preview)',
            description: `${pending.name} placed in ${pending.folder}.`,
            variant: 'success',
          });
        } else {
          setUploads((prev) =>
            prev.map((u) => (u.id === id ? { ...u, progress } : u))
          );
        }
      }, 220);

      uploadIntervalsRef.current.push(intervalId);
    });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      simulateFileUpload(e.dataTransfer.files);
    }
  };

  const handleOpenRename = (file: CollabFile) => {
    setRenameFile(file);
    setRenameValue(file.name);
  };

  const handleConfirmRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameFile) return;
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    updateWorkspace((prev) => ({
      ...prev,
      files: prev.files.map((f) =>
        f.id === renameFile.id
          ? { ...f, name: trimmed, kind: inferFileKind(trimmed) }
          : f
      ),
    }));
    toast({ title: 'File renamed (preview)', description: trimmed });
    setRenameFile(null);
    setRenameValue('');
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    updateWorkspace((prev) => ({
      ...prev,
      files: prev.files.filter((f) => f.id !== deleteTarget.id),
    }));
    toast({ title: 'File removed (preview)', description: deleteTarget.name });
    setDeleteTarget(null);
  };

  const handleMockDownload = (file: CollabFile) => {
    toast({
      title: 'Download simulated (preview)',
      description: `${file.name} (${file.sizeLabel}) requires cloud storage integration to download real bytes.`,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Folders Sidebar */}
      <aside className="space-y-4 lg:col-span-3">
        <div className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3.5 shadow-[var(--pf-shadow-sm)]">
          <div className="mb-3 flex items-center justify-between px-1">
            <h4 className="font-display text-xs font-bold text-[var(--pf-text-primary)]">
              Folders
            </h4>
            <span className="font-mono text-[10px] text-[var(--pf-text-muted)] tabular-nums">
              {data.files.length} files
            </span>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedFolder('all')}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                selectedFolder === 'all'
                  ? 'bg-[var(--pf-bg-selected)] font-semibold text-[var(--pf-text-primary)]'
                  : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)]'
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">All Files</span>
              </span>
              <span className="font-mono text-[10px] opacity-75 tabular-nums">
                {data.files.length}
              </span>
            </button>

            {COLLAB_FOLDERS.map((folder) => {
              const active = selectedFolder === folder;
              const count = folderCounts.get(folder) ?? 0;
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => setSelectedFolder(folder)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--pf-bg-selected)] font-semibold text-[var(--pf-text-primary)]'
                      : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)]'
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Folder className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    <span className="truncate">{folder}</span>
                  </span>
                  <span className="font-mono text-[10px] opacity-75 tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-4 shadow-[var(--pf-shadow-sm)]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--pf-text-primary)]">
            <HardDrive className="h-4 w-4 text-[var(--pf-primary)]" />
            <span>Preview Storage</span>
          </div>
          <p className="mt-2 font-display text-lg font-bold text-[var(--pf-text-primary)] tabular-nums">
            {formatBytes(totalBytes)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--pf-text-muted)]">
            Across {data.files.length} metadata {data.files.length === 1 ? 'entry' : 'entries'}
          </p>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--ph-lavender-border)] bg-[var(--pf-bg-selected)]/70 p-2.5 text-[11px] leading-relaxed text-[var(--pf-text-primary)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Temporary frontend preview only. Uploaded files are not sent to any server or cloud bucket.
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <section className="space-y-4 lg:col-span-9">
        {/* Drag-and-Drop Upload Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col gap-3 rounded-2xl border-2 border-dashed p-5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
            isDragging
              ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)]/60'
              : 'border-[var(--pf-border-medium)] bg-[var(--ph-bg-subtle)]'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--pf-bg-elevated)] text-[var(--pf-primary)] shadow-[var(--pf-shadow-sm)]">
              <Upload className="h-5 w-5" />
            </span>
            <div>
              <h4 className="font-display text-sm font-bold text-[var(--pf-text-primary)]">
                Upload project files (preview)
              </h4>
              <p className="mt-0.5 text-xs text-[var(--pf-text-secondary)]">
                Drag and drop PDF, DOC/DOCX, PPT/PPTX, Excel, images, ZIP, or other files here.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {selectedFolder === 'all' && (
              <Select
                aria-label="Destination folder"
                value={uploadTargetFolder}
                onChange={(e) => setUploadTargetFolder(e.target.value as CollabFolderName)}
                className="h-9 w-44 bg-[var(--pf-bg-elevated)] text-xs"
              >
                {COLLAB_FOLDERS.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </Select>
            )}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.gif,.webp,.svg,.zip,.rar,.7z,.txt,.md"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  simulateFileUpload(e.target.files);
                }
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-9"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Choose Files</span>
            </Button>
          </div>
        </div>

        {/* Simulated Upload Progress Bars */}
        {uploads.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3.5 shadow-[var(--pf-shadow-sm)]">
            {uploads.map((item) => (
              <div key={item.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[var(--pf-text-primary)]">
                    Uploading {item.name} → {item.folder}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[var(--pf-primary-hover)] tabular-nums">
                    {item.progress}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pf-bg-secondary)]">
                  <div
                    className="h-full rounded-full bg-[var(--pf-primary)] transition-all duration-150"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3 shadow-[var(--pf-shadow-sm)] sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files, folders, or uploaders..."
              className="h-9 pl-8 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select
              aria-label="Filter by file type"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as 'all' | CollabFileKind)}
              className="h-9 w-36 text-xs"
            >
              {FILE_KIND_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <div className="inline-flex rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-secondary)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]'
                    : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--pf-bg-elevated)] text-[var(--pf-text-primary)] shadow-[var(--pf-shadow-sm)]'
                    : 'text-[var(--pf-text-secondary)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* File Listing */}
        {filteredFiles.length === 0 ? (
          <div className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-10 text-center">
            <Folder className="mx-auto h-7 w-7 text-[var(--pf-text-muted)]" />
            <p className="mt-2 font-display text-sm font-semibold text-[var(--pf-text-primary)]">
              No files match this view
            </p>
            <p className="mt-1 text-xs text-[var(--pf-text-secondary)]">
              Upload a preview file above or switch to another folder.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredFiles.map((file) => {
              const meta = FILE_KIND_META[file.kind];
              const Icon = meta.Icon;
              const uploader = membersById.get(file.uploadedById);

              return (
                <article
                  key={file.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-4 shadow-[var(--pf-shadow-sm)] transition-all hover:border-[var(--pf-border-hover)] hover:shadow-[var(--pf-shadow-md)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: meta.bg, color: meta.ink }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: meta.bg, color: meta.ink }}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      className="mt-3 block w-full truncate text-left font-display text-sm font-semibold text-[var(--pf-text-primary)] hover:text-[var(--pf-primary-hover)] cursor-pointer"
                      title={file.name}
                    >
                      {file.name}
                    </button>
                    <p className="mt-0.5 text-[11px] text-[var(--pf-text-muted)]">
                      {file.folder} · <span className="font-mono tabular-nums">{file.sizeLabel}</span>
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--pf-border-default)] pt-3">
                    <div className="flex min-w-0 items-center gap-2">
                      {uploader && <CollabAvatar member={uploader} size="xs" />}
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-[var(--pf-text-primary)]">
                          {uploader?.name.replace(/\s*\(.*?\)/, '') ?? 'Team Member'}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                          {file.uploadedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewFile(file)}
                        aria-label={`Preview ${file.name}`}
                        className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-selected)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMockDownload(file)}
                        aria-label={`Download ${file.name}`}
                        className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--ph-sky-soft)] hover:text-[var(--ph-sky-ink)] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRename(file)}
                        aria-label={`Rename ${file.name}`}
                        className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(file)}
                        aria-label={`Delete ${file.name}`}
                        className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--ph-error-soft)] hover:text-[var(--ph-error-ink)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] shadow-[var(--pf-shadow-sm)]">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-[var(--pf-border-medium)] bg-[var(--pf-bg-secondary)] text-[11px] font-semibold text-[var(--pf-text-secondary)]">
                <tr>
                  <th className="px-4 py-3">File Name</th>
                  <th className="px-3 py-3">Folder</th>
                  <th className="px-3 py-3">Size</th>
                  <th className="px-3 py-3">Uploaded By</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pf-border-default)]">
                {filteredFiles.map((file) => {
                  const meta = FILE_KIND_META[file.kind];
                  const Icon = meta.Icon;
                  const uploader = membersById.get(file.uploadedById);

                  return (
                    <tr key={file.id} className="hover:bg-[var(--ph-bg-subtle)]">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setPreviewFile(file)}
                          className="flex items-center gap-2.5 text-left font-medium text-[var(--pf-text-primary)] hover:text-[var(--pf-primary-hover)] cursor-pointer"
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                            style={{ backgroundColor: meta.bg, color: meta.ink }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="truncate max-w-[220px]">{file.name}</span>
                        </button>
                      </td>
                      <td className="px-3 py-3 text-[var(--pf-text-secondary)]">{file.folder}</td>
                      <td className="px-3 py-3 font-mono text-[11px] text-[var(--pf-text-secondary)] tabular-nums">
                        {file.sizeLabel}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          {uploader && <CollabAvatar member={uploader} size="xs" />}
                          <span className="truncate text-[var(--pf-text-primary)]">
                            {uploader?.name.replace(/\s*\(.*?\)/, '') ?? 'Member'}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] text-[var(--pf-text-muted)] tabular-nums">
                        {file.uploadedAt}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setPreviewFile(file)}
                            aria-label={`Preview ${file.name}`}
                            className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-selected)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMockDownload(file)}
                            aria-label={`Download ${file.name}`}
                            className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--ph-sky-soft)] hover:text-[var(--ph-sky-ink)] cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenRename(file)}
                            aria-label={`Rename ${file.name}`}
                            className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(file)}
                            aria-label={`Delete ${file.name}`}
                            className="rounded-md p-1.5 text-[var(--pf-text-muted)] hover:bg-[var(--ph-error-soft)] hover:text-[var(--ph-error-ink)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* File Preview Dialog */}
      <Dialog open={Boolean(previewFile)} onOpenChange={(open) => !open && setPreviewFile(null)}>
        <DialogContent className="max-w-md">
          {previewFile && (() => {
            const meta = FILE_KIND_META[previewFile.kind];
            const Icon = meta.Icon;
            const uploader = membersById.get(previewFile.uploadedById);
            return (
              <>
                <DialogTitle>{previewFile.name}</DialogTitle>
                <DialogDescription>
                  Frontend metadata preview stored temporarily for this workspace.
                </DialogDescription>
                <div className="mt-4 space-y-4">
                  <div
                    className="flex flex-col items-center justify-center rounded-xl border border-[var(--pf-border-default)] p-8 text-center"
                    style={{ backgroundColor: meta.bg }}
                  >
                    <Icon className="h-10 w-10" />
                    <p className="mt-2 text-xs font-semibold" style={{ color: meta.ink }}>
                      {meta.label} Preview Placeholder
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--pf-text-secondary)]">
                      Connect cloud object storage (e.g., Supabase Storage) to render live previews.
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] p-3 text-xs">
                    <div>
                      <dt className="text-[10px] font-medium text-[var(--pf-text-muted)]">Folder</dt>
                      <dd className="font-semibold text-[var(--pf-text-primary)]">{previewFile.folder}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-medium text-[var(--pf-text-muted)]">Size</dt>
                      <dd className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
                        {previewFile.sizeLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-medium text-[var(--pf-text-muted)]">Uploaded By</dt>
                      <dd className="font-semibold text-[var(--pf-text-primary)]">
                        {uploader?.name.replace(/\s*\(.*?\)/, '') ?? 'Member'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-medium text-[var(--pf-text-muted)]">Date</dt>
                      <dd className="font-mono font-semibold text-[var(--pf-text-primary)] tabular-nums">
                        {previewFile.uploadedAt}
                      </dd>
                    </div>
                  </dl>

                  {previewFile.description && (
                    <p className="text-xs leading-relaxed text-[var(--pf-text-secondary)]">
                      {previewFile.description}
                    </p>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleMockDownload(previewFile)}>
                      <Download className="h-3.5 w-3.5" />
                      <span>Download (Mock)</span>
                    </Button>
                    <Button size="sm" onClick={() => setPreviewFile(null)}>
                      Close
                    </Button>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Rename File Dialog */}
      <Dialog open={Boolean(renameFile)} onOpenChange={(open) => !open && setRenameFile(null)}>
        <DialogContent className="max-w-sm">
          <DialogTitle>Rename File</DialogTitle>
          <DialogDescription>
            Update the display name for this preview file entry.
          </DialogDescription>
          <form onSubmit={handleConfirmRename} className="mt-4 space-y-3">
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder="Enter new file name"
              required
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setRenameFile(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save Name
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogTitle>Delete File?</DialogTitle>
          <DialogDescription>
            Remove <span className="font-semibold text-[var(--pf-text-primary)]">{deleteTarget?.name}</span> from this workspace preview?
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleConfirmDelete}
              className="border-[var(--ph-error-border)] bg-[var(--ph-error-soft)] text-[var(--ph-error-ink)] hover:bg-[#E5E5E5]"
            >
              Delete File
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
