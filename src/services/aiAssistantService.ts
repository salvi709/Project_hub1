export interface AssistantHistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

export interface SendAssistantMessageParams {
  message: string;
  history: AssistantHistoryEntry[];
  route: string;
  workspaceMode: 'guest' | 'authenticated';
  signal?: AbortSignal;
}

export interface SendAssistantMessageResult {
  reply: string;
}

export class AssistantRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AssistantRequestError';
    this.status = status;
  }
}

export async function sendAssistantMessage(
  params: SendAssistantMessageParams
): Promise<SendAssistantMessageResult> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      message: params.message,
      history: params.history,
      route: params.route,
      workspaceMode: params.workspaceMode,
    }),
  });

  let payload: { reply?: unknown; error?: unknown } | null;
  try {
    payload = (await response.json()) as { reply?: unknown; error?: unknown };
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorMessage =
      payload && typeof payload.error === 'string' && payload.error.trim()
        ? payload.error.trim()
        : response.status === 429
        ? 'Too many messages right now. Please wait a moment and try again.'
        : 'Unable to reach ProjectFlow AI right now. Please try again.';
    throw new AssistantRequestError(errorMessage, response.status);
  }

  const reply =
    payload && typeof payload.reply === 'string' ? payload.reply.trim() : '';

  if (!reply) {
    throw new AssistantRequestError(
      'The assistant returned an empty response. Please try again.',
      502
    );
  }

  return { reply };
}
