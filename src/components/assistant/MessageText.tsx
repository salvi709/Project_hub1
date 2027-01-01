import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface MessageTextProps {
  text: string;
  onNavigate?: (path: string) => void;
}

const INTERNAL_ROUTE_PATTERN =
  /^\/(?:overview|projects(?:\?tab=(?:personal|collab))?|tasks|calendar|notes|github|analytics|profile|settings)$/;

function renderInline(
  line: string,
  keyPrefix: string,
  onNavigate?: (path: string) => void
): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-${idx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={tokenKey} className="font-semibold text-[var(--pf-text-heading)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const inner = token.slice(1, -1).trim();
      if (INTERNAL_ROUTE_PATTERN.test(inner) && onNavigate) {
        parts.push(
          <button
            key={tokenKey}
            type="button"
            onClick={() => onNavigate(inner)}
            className="mx-0.5 inline-flex items-center gap-0.5 rounded-md border border-[var(--pf-border-medium)] bg-[var(--pf-bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--pf-text-primary)] transition-colors hover:bg-[var(--pf-inverted-bg)] hover:text-[var(--pf-inverted-text)] cursor-pointer align-baseline"
          >
            <span>{inner}</span>
            <ArrowUpRight className="h-2.5 w-2.5 shrink-0" />
          </button>
        );
      } else {
        parts.push(
          <code
            key={tokenKey}
            className="rounded border border-[var(--pf-border-subtle)] bg-[var(--pf-bg-secondary)] px-1 py-0.5 font-mono text-[11.5px] text-[var(--pf-text-primary)]"
          >
            {inner}
          </code>
        );
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}

/**
 * Safe, dependency-free React renderer for assistant messages.
 * Supports paragraphs, bold emphasis, inline code, bullet/numbered lists,
 * and clickable internal ProjectFlow route pills with zero HTML injection.
 */
export const MessageText: React.FC<MessageTextProps> = ({ text, onNavigate }) => {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 list-disc space-y-1 pl-4">
          {items.map((item, idx) => (
            <li key={`li-${idx}`} className="leading-relaxed">
              {renderInline(item, `ul-${i}-${idx}`, onNavigate)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-1.5 list-decimal space-y-1 pl-4">
          {items.map((item, idx) => (
            <li key={`oli-${idx}`} className="leading-relaxed">
              {renderInline(item, `ol-${i}-${idx}`, onNavigate)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInline(trimmed, `p-${i}`, onNavigate)}
      </p>
    );
    i++;
  }

  return <div className="space-y-1.5 text-[13px]">{blocks}</div>;
};
