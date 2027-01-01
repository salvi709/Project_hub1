import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  Minus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { cn } from '../../lib/utils';
import {
  type AssistantHistoryEntry,
  sendAssistantMessage,
} from '../../services/aiAssistantService';
import { MessageText } from './MessageText';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  error?: boolean;
  retryPrompt?: string;
}

const STORAGE_KEY = 'pf-ai-chat-history-v1';
const MAX_INPUT_LENGTH = 1200;
const MAX_STORED_MESSAGES = 40;

const SUGGESTED_QUESTIONS = [
  'Personal vs Collab projects — how should I use each?',
  'How does the Tasks Kanban board work?',
  'What can I do inside a Collab Workspace?',
  'Tips for organizing notes and upcoming deadlines',
];

const ROUTE_LABELS: Array<{ match: (path: string) => boolean; label: string }> = [
  { match: (p) => p === '/overview', label: 'Overview' },
  { match: (p) => p.startsWith('/projects/'), label: 'Project Workspace' },
  { match: (p) => p === '/projects', label: 'Projects' },
  { match: (p) => p === '/tasks', label: 'Tasks' },
  { match: (p) => p === '/calendar', label: 'Calendar' },
  { match: (p) => p === '/notes', label: 'Notes' },
  { match: (p) => p === '/github', label: 'GitHub' },
  { match: (p) => p === '/analytics', label: 'Analytics' },
  { match: (p) => p === '/profile', label: 'Profile' },
  { match: (p) => p === '/settings', label: 'Settings' },
];

function getRouteLabel(pathname: string): string {
  const hit = ROUTE_LABELS.find((item) => item.match(pathname));
  return hit ? hit.label : 'Workspace';
}

function loadSessionMessages(): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((m): m is ChatMessage => {
        if (!m || typeof m !== 'object') return false;
        const item = m as Partial<ChatMessage>;
        return (
          typeof item.id === 'string' &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.text === 'string' &&
          typeof item.createdAt === 'number'
        );
      })
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

function saveSessionMessages(messages: ChatMessage[]) {
  if (typeof window === 'undefined') return;
  try {
    const clean = messages.filter((m) => !m.error).slice(-MAX_STORED_MESSAGES);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

function formatTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const ProjectFlowAssistant: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isGuestMode } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSessionMessages());
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const pageLabel = useMemo(() => getRouteLabel(location.pathname), [location.pathname]);
  const hasConversation = messages.length > 0;

  useEffect(() => {
    saveSessionMessages(messages);
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: messages.length <= 1 ? 'auto' : 'smooth',
      });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 120);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const resizeTextarea = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 108)}px`;
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value.slice(0, MAX_INPUT_LENGTH));
    resizeTextarea(e.target);
  };

  const handleSend = useCallback(
    async (rawText?: string, isRetry = false) => {
      const trimmed = (rawText ?? input).trim();
      if (!trimmed || isLoading) return;

      const history: AssistantHistoryEntry[] = messages
        .filter((m) => !m.error)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      if (!isRetry) {
        const userMessage: ChatMessage = {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'user',
          text: trimmed,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
        }
      } else {
        // Remove previous error bubble before retrying
        setMessages((prev) => prev.filter((m) => !(m.error && m.retryPrompt === trimmed)));
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      try {
        const result = await sendAssistantMessage({
          message: trimmed,
          history: isRetry ? history.slice(0, -1) : history,
          route: location.pathname,
          workspaceMode: isGuestMode ? 'guest' : 'authenticated',
          signal: controller.signal,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'assistant',
            text: result.reply,
            createdAt: Date.now(),
          },
        ]);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to reach ProjectFlow AI right now. Please try again.';
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'assistant',
            text: message,
            createdAt: Date.now(),
            error: true,
            retryPrompt: trimmed,
          },
        ]);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsLoading(false);
      }
    },
    [input, isGuestMode, isLoading, location.pathname, messages]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
    setMessages([]);
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    textareaRef.current?.focus();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleRouteNavigate = (path: string) => {
    navigate(path);
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Floating Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="ProjectFlow AI Assistant"
            aria-modal="false"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{
              transformOrigin: 'bottom right',
              backgroundColor: 'var(--pf-ai-surface)',
              borderColor: 'var(--pf-ai-border)',
              boxShadow: 'var(--pf-ai-shadow)',
            }}
            className="fixed inset-x-3 bottom-20 z-40 flex h-[min(74dvh,560px)] flex-col overflow-hidden rounded-2xl border backdrop-blur-xl sm:inset-x-auto sm:right-5 sm:bottom-20 sm:h-[min(600px,calc(100vh-112px))] sm:w-[400px]"
          >
            {/* Header */}
            <header
              style={{
                backgroundColor: 'var(--pf-ai-header)',
                borderColor: 'var(--pf-ai-border)',
              }}
              className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-md"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-xs)]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-sm font-bold tracking-tight text-[var(--pf-text-heading)]">
                    ProjectFlow AI
                  </h2>
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--pf-text-muted)]">
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full bg-[var(--pf-text-primary)]',
                        isLoading ? 'pf-live-dot' : 'opacity-80'
                      )}
                    />
                    <span className="truncate">
                      {isLoading ? 'Thinking…' : `Ready · ${pageLabel}`}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {hasConversation && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--pf-text-muted)] transition-colors hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-border-focus)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Minimize assistant"
                  aria-label="Minimize ProjectFlow AI"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--pf-text-muted)] transition-colors hover:bg-[var(--pf-bg-hover)] hover:text-[var(--pf-text-primary)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-border-focus)]"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Messages Scroll Area */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
            >
              {/* Welcome State */}
              <div
                style={{
                  backgroundColor: 'var(--pf-ai-bubble)',
                  borderColor: 'var(--pf-ai-bubble-border)',
                }}
                className="rounded-2xl rounded-tl-sm border px-3.5 py-3 text-[var(--pf-text-primary)]"
              >
                <p className="font-display text-[13px] font-semibold text-[var(--pf-text-heading)]">
                  Hi! I&apos;m ProjectFlow AI.
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--pf-text-secondary)]">
                  Ask me how to organize projects, manage Kanban tasks, collaborate with a team,
                  navigate workspaces, or sharpen your daily workflow.
                </p>
              </div>

              {!hasConversation && (
                <div className="space-y-1.5">
                  <p className="px-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pf-text-muted)]">
                    Suggested questions
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {SUGGESTED_QUESTIONS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void handleSend(prompt)}
                        style={{
                          backgroundColor: 'var(--pf-ai-chip-bg)',
                          borderColor: 'var(--pf-ai-bubble-border)',
                        }}
                        className="group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] font-medium text-[var(--pf-text-primary)] transition-colors hover:bg-[var(--pf-ai-chip-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        <span className="leading-snug">{prompt}</span>
                        <ArrowUp className="h-3.5 w-3.5 shrink-0 rotate-45 text-[var(--pf-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--pf-text-primary)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Conversation Messages */}
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                if (isUser) {
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="flex flex-col items-end gap-1"
                    >
                      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-[var(--pf-inverted-bg)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-xs)]">
                        {msg.text}
                      </div>
                      <span className="px-1 text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                        {formatTime(msg.createdAt)}
                      </span>
                    </motion.div>
                  );
                }

                if (msg.error) {
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="flex flex-col items-start gap-1"
                    >
                      <div className="flex max-w-[92%] items-start gap-2.5 rounded-2xl rounded-bl-sm border border-[var(--pf-border-strong)] bg-[var(--pf-bg-secondary)] px-3.5 py-2.5 text-[var(--pf-text-primary)]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pf-text-primary)]" />
                        <div className="min-w-0 space-y-2">
                          <p className="text-[12.5px] leading-relaxed">{msg.text}</p>
                          {msg.retryPrompt && (
                            <button
                              type="button"
                              onClick={() => void handleSend(msg.retryPrompt, true)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--pf-border-strong)] bg-[var(--pf-bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--pf-text-primary)] transition-colors hover:bg-[var(--pf-inverted-bg)] hover:text-[var(--pf-inverted-text)] cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Retry
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                }

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="group flex flex-col items-start gap-1"
                  >
                    <div
                      style={{
                        backgroundColor: 'var(--pf-ai-bubble)',
                        borderColor: 'var(--pf-ai-bubble-border)',
                      }}
                      className="max-w-[92%] break-words rounded-2xl rounded-bl-sm border px-3.5 py-2.5 text-[var(--pf-text-primary)]"
                    >
                      <MessageText text={msg.text} onNavigate={handleRouteNavigate} />
                    </div>
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-[10px] text-[var(--pf-text-muted)] tabular-nums">
                        {formatTime(msg.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.text)}
                        aria-label="Copy response"
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--pf-text-muted)] opacity-0 transition-opacity hover:text-[var(--pf-text-primary)] group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-2.5 w-2.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-2.5 w-2.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                );
              })}

              {/* Typing Indicator */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className="flex items-start"
                  aria-live="polite"
                  aria-label="ProjectFlow AI is typing"
                >
                  <div
                    style={{
                      backgroundColor: 'var(--pf-ai-bubble)',
                      borderColor: 'var(--pf-ai-bubble-border)',
                    }}
                    className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border px-3.5 py-3"
                  >
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="h-1.5 w-1.5 rounded-full bg-[var(--pf-text-secondary)]"
                        animate={{ opacity: [0.3, 1, 0.3], y: [0, -2.5, 0] }}
                        transition={{
                          duration: 0.9,
                          delay: dot * 0.16,
                          repeat: Number.POSITIVE_INFINITY,
                          ease: 'easeInOut',
                        }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Composer */}
            <footer
              style={{
                backgroundColor: 'var(--pf-ai-composer)',
                borderColor: 'var(--pf-ai-border)',
              }}
              className="shrink-0 border-t px-3 pt-2.5 pb-2.5 backdrop-blur-md"
            >
              <div className="flex items-end gap-2 rounded-xl border border-[var(--pf-border-medium)] bg-[var(--pf-input-bg)] px-2.5 py-1.5 transition-colors focus-within:border-[var(--pf-border-focus)]">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  placeholder="Ask about ProjectFlow…"
                  aria-label="Message ProjectFlow AI"
                  className="max-h-[108px] flex-1 resize-none bg-transparent py-1 text-[13px] leading-relaxed text-[var(--pf-input-text)] placeholder:text-[var(--pf-input-placeholder)] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!input.trim() || isLoading}
                  onClick={() => void handleSend()}
                  aria-label="Send message"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)] transition-all duration-150 hover:bg-[var(--pf-inverted-bg-hover)] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5 text-[10px] text-[var(--pf-text-muted)]">
                <span>Enter to send · Shift+Enter for new line</span>
                {input.length > 900 ? (
                  <span className="font-mono tabular-nums">
                    {input.length}/{MAX_INPUT_LENGTH}
                  </span>
                ) : (
                  <span className="hidden sm:inline">Guidance only</span>
                )}
              </div>
            </footer>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close ProjectFlow AI' : 'Open ProjectFlow AI Assistant'}
        aria-expanded={isOpen}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.96 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'fixed right-4 bottom-4 z-40 inline-flex h-12 w-12 items-center justify-center gap-2 rounded-full border border-[var(--pf-inverted-border)] bg-[var(--pf-inverted-bg)] text-[var(--pf-inverted-text)] shadow-[var(--pf-shadow-lg)] transition-colors hover:bg-[var(--pf-inverted-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pf-border-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pf-bg-page)] sm:right-5 sm:bottom-5 sm:h-11 cursor-pointer',
          !isOpen && 'sm:w-auto sm:px-4'
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isOpen ? (
            <motion.span
              key="close-icon"
              initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
              transition={{ duration: 0.14 }}
              className="flex items-center justify-center"
            >
              <X className="h-4.5 w-4.5" />
            </motion.span>
          ) : (
            <motion.span
              key="open-icon"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.14 }}
              className="flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span className="hidden font-display text-[13px] font-semibold tracking-tight sm:inline">
                Ask AI
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  );
};
