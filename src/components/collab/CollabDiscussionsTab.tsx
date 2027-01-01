import React, { useMemo, useState } from 'react';
import {
  CornerDownRight,
  Edit3,
  Hash,
  Megaphone,
  Paperclip,
  Pin,
  Plus,
  Search,
  Send,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import { createActivityEvent, getCollabTimestamp } from '../../features/collab/collabStore';
import {
  COLLAB_ROLE_META,
  type CollabChannel,
  type CollabMessage,
  type CollabWorkspaceData,
} from '../../features/collab/types';
import { Button } from '../ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { useToast } from '../ui/ToastProvider';
import { CollabAvatar } from './CollabAvatar';

interface CollabDiscussionsTabProps {
  data: CollabWorkspaceData;
  updateWorkspace: (updater: (prev: CollabWorkspaceData) => CollabWorkspaceData) => void;
}

const QUICK_EMOJIS = ['👍', '❤️', '🎉', '🚀', '👀', '✅'];

export const CollabDiscussionsTab: React.FC<CollabDiscussionsTabProps> = ({
  data,
  updateWorkspace,
}) => {
  const { toast } = useToast();
  const currentUser = data.members.find((m) => m.isCurrentUser) ?? data.members[0];

  const [activeChannelId, setActiveChannelId] = useState<string>(
    data.channels[0]?.id ?? 'ch-announcements'
  );
  const [search, setSearch] = useState('');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  const [composer, setComposer] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState('');
  const [attachInputOpen, setAttachInputOpen] = useState(false);

  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');

  const membersById = useMemo(
    () => new Map(data.members.map((m) => [m.id, m])),
    [data.members]
  );

  const activeChannel: CollabChannel =
    data.channels.find((c) => c.id === activeChannelId) ?? data.channels[0];

  const channelMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.messages.filter((m) => {
      if (m.channelId !== activeChannel?.id) return false;
      if (showPinnedOnly && !m.pinned) return false;
      if (q && !m.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.messages, activeChannel, search, showPinnedOnly]);

  const pinnedCount = useMemo(
    () =>
      data.messages.filter((m) => m.channelId === activeChannel?.id && m.pinned).length,
    [data.messages, activeChannel]
  );

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = composer.trim();
    if (!text || !activeChannel) return;

    const newMsg: CollabMessage = {
      id: `cmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      channelId: activeChannel.id,
      memberId: currentUser?.id ?? 'owner',
      content: text,
      timestamp: getCollabTimestamp(),
      pinned: false,
      attachmentNames: pendingAttachment.trim() ? [pendingAttachment.trim()] : undefined,
      reactions: [],
      replies: [],
    };

    updateWorkspace((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
      activity: [
        createActivityEvent(
          'discussion_posted',
          currentUser?.id ?? 'owner',
          currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
          `posted in #${activeChannel.name}`,
          text.slice(0, 48)
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));

    setComposer('');
    setPendingAttachment('');
    setAttachInputOpen(false);
  };

  const handleToggleReaction = (msgId: string, emoji: string) => {
    const myId = currentUser?.id ?? 'owner';
    updateWorkspace((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => {
        if (m.id !== msgId) return m;
        const existing = m.reactions.find((r) => r.emoji === emoji);
        if (!existing) {
          return {
            ...m,
            reactions: [...m.reactions, { emoji, memberIds: [myId] }],
          };
        }
        const already = existing.memberIds.includes(myId);
        const nextIds = already
          ? existing.memberIds.filter((id) => id !== myId)
          : [...existing.memberIds, myId];
        return {
          ...m,
          reactions:
            nextIds.length === 0
              ? m.reactions.filter((r) => r.emoji !== emoji)
              : m.reactions.map((r) =>
                  r.emoji === emoji ? { ...r, memberIds: nextIds } : r
                ),
        };
      }),
    }));
  };

  const handleTogglePin = (msgId: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === msgId ? { ...m, pinned: !m.pinned } : m
      ),
    }));
  };

  const handleSaveEdit = (msgId: string) => {
    if (!editingText.trim()) return;
    updateWorkspace((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === msgId ? { ...m, content: editingText.trim(), edited: true } : m
      ),
    }));
    setEditingMsgId(null);
    setEditingText('');
  };

  const handleDeleteMessage = (msgId: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      messages: prev.messages.filter((m) => m.id !== msgId),
    }));
    toast({ title: 'Message removed (preview)' });
  };

  const handleAddReply = (msgId: string) => {
    if (!replyText.trim()) return;
    updateWorkspace((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === msgId
          ? {
              ...m,
              replies: [
                ...m.replies,
                {
                  id: `rep-${Date.now()}`,
                  memberId: currentUser?.id ?? 'owner',
                  content: replyText.trim(),
                  timestamp: getCollabTimestamp(),
                },
              ],
            }
          : m
      ),
    }));
    setReplyText('');
    setReplyingToId(null);
  };

  const handleCreateChannel = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = newChannelName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!slug) return;
    const ch: CollabChannel = {
      id: `ch-${Date.now()}`,
      name: slug,
      description: newChannelDesc.trim() || `Team discussions for #${slug}`,
    };
    updateWorkspace((prev) => ({
      ...prev,
      channels: [...prev.channels, ch],
      activity: [
        createActivityEvent(
          'discussion_posted',
          currentUser?.id ?? 'owner',
          currentUser?.name.replace(/\s*\(.*?\)/, '') ?? 'You',
          'created channel',
          `#${slug}`
        ),
        ...prev.activity,
      ].slice(0, 60),
    }));
    setActiveChannelId(ch.id);
    setNewChannelName('');
    setNewChannelDesc('');
    setCreateChannelOpen(false);
    toast({ title: 'Channel created (preview)', description: `#${slug}`, variant: 'success' });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Channels Sidebar */}
      <aside className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] p-3.5 shadow-[var(--pf-shadow-sm)] lg:col-span-3">
        <div className="mb-3 flex items-center justify-between gap-2 px-1">
          <h4 className="font-display text-xs font-bold text-[var(--pf-text-primary)]">
            Channels
          </h4>
          <button
            type="button"
            onClick={() => setCreateChannelOpen(true)}
            aria-label="Create channel"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)] hover:bg-[var(--pf-bg-hover)] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          {data.channels.map((ch) => {
            const active = ch.id === activeChannel?.id;
            const msgCount = data.messages.filter((m) => m.channelId === ch.id).length;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setActiveChannelId(ch.id);
                  setShowPinnedOnly(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--pf-bg-selected)] font-semibold text-[var(--pf-text-primary)]'
                    : 'text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)]'
                }`}
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  {ch.isAnnouncement ? (
                    <Megaphone className="h-3.5 w-3.5 shrink-0 text-[var(--ph-peach-ink)]" />
                  ) : (
                    <Hash className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  )}
                  <span className="truncate">{ch.name}</span>
                </span>
                {msgCount > 0 && (
                  <span className="shrink-0 font-mono text-[10px] opacity-70 tabular-nums">
                    {msgCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-subtle)] p-3 text-[11px] text-[var(--pf-text-secondary)]">
          <p className="font-semibold text-[var(--pf-text-primary)]">Preview Mode</p>
          <p className="mt-0.5 leading-relaxed">
            Messages, reactions, and threads are interactive mock previews stored locally for this workspace.
          </p>
        </div>
      </aside>

      {/* Main Discussion Panel */}
      <section className="flex min-h-[540px] flex-col rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] shadow-[var(--pf-shadow-sm)] lg:col-span-9">
        {/* Channel Header */}
        <div className="flex flex-col gap-3 border-b border-[var(--pf-border-default)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {activeChannel?.isAnnouncement ? (
                <Megaphone className="h-4 w-4 shrink-0 text-[var(--ph-peach-ink)]" />
              ) : (
                <Hash className="h-4 w-4 shrink-0 text-[var(--pf-primary)]" />
              )}
              <h3 className="font-display text-sm font-bold text-[var(--pf-text-primary)]">
                {activeChannel?.name}
              </h3>
              {activeChannel?.isAnnouncement && (
                <span className="rounded-md bg-[var(--ph-peach-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ph-peach-ink)]">
                  Announcements
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-[var(--pf-text-secondary)]">
              {activeChannel?.description}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-40 sm:w-48">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search channel..."
                className="h-8 pl-8 text-xs"
              />
            </div>
            <Button
              type="button"
              variant={showPinnedOnly ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setShowPinnedOnly((p) => !p)}
              className="h-8 whitespace-nowrap"
            >
              <Pin className="h-3.5 w-3.5" />
              <span>Pinned ({pinnedCount})</span>
            </Button>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {channelMessages.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--pf-text-muted)]">
              {showPinnedOnly
                ? 'No pinned messages in this channel yet.'
                : `No messages in #${activeChannel?.name} yet. Start the conversation below!`}
            </div>
          ) : (
            channelMessages.map((msg) => {
              const author = membersById.get(msg.memberId);
              const roleMeta = author ? COLLAB_ROLE_META[author.role] : null;
              const isEditing = editingMsgId === msg.id;

              return (
                <article
                  key={msg.id}
                  className={`group rounded-xl border p-3.5 transition-colors ${
                    msg.pinned
                      ? 'border-[var(--pf-border-medium)] bg-[var(--pf-bg-selected)]/35'
                      : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] hover:bg-[var(--pf-bg-hover)]/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {author && <CollabAvatar member={author} size="md" showStatus />}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[var(--pf-text-primary)]">
                            {author?.name.replace(/\s*\(.*?\)/, '') ?? 'Team Member'}
                          </span>
                          {roleMeta && (
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                              style={{ backgroundColor: roleMeta.bg, color: roleMeta.ink }}
                            >
                              {roleMeta.shortLabel}
                            </span>
                          )}
                          <span className="text-[11px] text-[var(--pf-text-muted)]">
                            {msg.timestamp}
                            {msg.edited ? ' · edited' : ''}
                          </span>
                          {msg.pinned && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--pf-text-primary)]">
                              <Pin className="h-3 w-3" />
                              Pinned
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleTogglePin(msg.id)}
                            title={msg.pinned ? 'Unpin' : 'Pin message'}
                            className="rounded p-1 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-selected)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                          >
                            <Pin className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsgId(msg.id);
                              setEditingText(msg.content);
                            }}
                            title="Edit message"
                            className="rounded p-1 text-[var(--pf-text-muted)] hover:bg-[var(--pf-bg-selected)] hover:text-[var(--pf-text-primary)] cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(msg.id)}
                            title="Delete message"
                            className="rounded p-1 text-[var(--pf-text-muted)] hover:bg-[var(--ph-error-soft)] hover:text-[var(--ph-error-ink)] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="mt-2 space-y-2">
                          <Textarea
                            rows={2}
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleSaveEdit(msg.id)}>
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingMsgId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--pf-text-primary)] whitespace-pre-line">
                          {msg.content}
                        </p>
                      )}

                      {msg.attachmentNames && msg.attachmentNames.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {msg.attachmentNames.map((fileName) => (
                            <span
                              key={fileName}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--pf-text-secondary)]"
                            >
                              <Paperclip className="h-3 w-3 text-[var(--pf-primary)]" />
                              {fileName}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Reactions + Thread trigger */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {msg.reactions.map((r) => {
                          const reacted = r.memberIds.includes(currentUser?.id ?? 'owner');
                          return (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => handleToggleReaction(msg.id, r.emoji)}
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                reacted
                                  ? 'border-[var(--pf-primary)] bg-[var(--pf-bg-selected)] text-[var(--pf-text-primary)]'
                                  : 'border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] text-[var(--pf-text-secondary)] hover:border-[var(--pf-border-hover)]'
                              }`}
                            >
                              <span>{r.emoji}</span>
                              <span className="font-mono text-[10px] tabular-nums">
                                {r.memberIds.length}
                              </span>
                            </button>
                          );
                        })}

                        <div className="inline-flex items-center gap-0.5 rounded-full border border-[var(--pf-border-default)] bg-[var(--pf-bg-elevated)] px-1.5 py-0.5">
                          <SmilePlus className="mr-0.5 h-3 w-3 text-[var(--pf-text-muted)]" />
                          {QUICK_EMOJIS.slice(0, 4).map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleToggleReaction(msg.id, emoji)}
                              className="px-0.5 text-[11px] hover:scale-125 transition-transform cursor-pointer"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setReplyingToId(replyingToId === msg.id ? null : msg.id)
                          }
                          className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[var(--pf-text-secondary)] hover:bg-[var(--pf-bg-secondary)] hover:text-[var(--pf-primary-hover)] cursor-pointer"
                        >
                          <CornerDownRight className="h-3 w-3" />
                          <span>
                            {msg.replies.length > 0
                              ? `${msg.replies.length} repl${msg.replies.length === 1 ? 'y' : 'ies'}`
                              : 'Reply'}
                          </span>
                        </button>
                      </div>

                      {/* Thread Replies */}
                      {msg.replies.length > 0 && (
                        <div className="mt-3 space-y-2 border-l-2 border-[var(--pf-bg-selected)] pl-3">
                          {msg.replies.map((rep) => {
                            const repAuthor = membersById.get(rep.memberId);
                            return (
                              <div key={rep.id} className="text-xs">
                                <span className="font-semibold text-[var(--pf-text-primary)]">
                                  {repAuthor?.name.replace(/\s*\(.*?\)/, '') ?? 'Member'}
                                </span>{' '}
                                <span className="text-[10px] text-[var(--pf-text-muted)]">
                                  {rep.timestamp}
                                </span>
                                <p className="mt-0.5 text-[var(--pf-text-secondary)]">
                                  {rep.content}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {replyingToId === msg.id && (
                        <div className="mt-2.5 flex gap-2">
                          <Input
                            placeholder="Reply in thread..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddReply(msg.id);
                              }
                            }}
                          />
                          <Button size="sm" onClick={() => handleAddReply(msg.id)}>
                            Send
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Message Composer */}
        <form
          onSubmit={handleSendMessage}
          className="border-t border-[var(--pf-border-default)] bg-[var(--ph-bg-subtle)] p-3.5 rounded-b-2xl space-y-2"
        >
          {attachInputOpen && (
            <div className="flex items-center gap-2">
              <Paperclip className="h-3.5 w-3.5 text-[var(--pf-primary)] shrink-0" />
              <Input
                placeholder="Attachment filename (preview), e.g. wireframe-v3.png"
                value={pendingAttachment}
                onChange={(e) => setPendingAttachment(e.target.value)}
                className="bg-[var(--pf-bg-elevated)] h-8 text-xs"
              />
            </div>
          )}
          <div className="flex items-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setAttachInputOpen((v) => !v)}
              aria-label="Attach file preview"
              className="shrink-0 bg-[var(--pf-bg-elevated)]"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <Input
              placeholder={`Message #${activeChannel?.name ?? 'general'}...`}
              value={composer}
              onChange={(e) => setComposer(e.target.value)}
              className="bg-[var(--pf-bg-elevated)]"
            />
            <Button type="submit" size="sm" disabled={!composer.trim()} className="shrink-0 h-9">
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </form>
      </section>

      {/* Create Channel Dialog */}
      <Dialog open={createChannelOpen} onOpenChange={setCreateChannelOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle>Create Discussion Channel</DialogTitle>
          <DialogDescription>
            Channels help organize team conversations inside this Collab Workspace only.
          </DialogDescription>
          <form onSubmit={handleCreateChannel} className="mt-4 space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ch-name" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Channel Name
              </label>
              <Input
                id="ch-name"
                required
                placeholder="e.g. qa-testing"
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ch-desc" className="text-xs font-medium text-[var(--pf-text-secondary)]">
                Topic / Description
              </label>
              <Input
                id="ch-desc"
                placeholder="What should the team discuss here?"
                value={newChannelDesc}
                onChange={(e) => setNewChannelDesc(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setCreateChannelOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Create Channel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
