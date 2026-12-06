import { ThumbsUp, ThumbsDown, Star, Zap, User } from 'lucide-react';
import { formatTimestamp } from '../utils/formatters';

/**
 * Lightweight, safe structured formatter for markdown headings, code blocks, lists, and inline bold/code.
 */
function renderFormattedContent(text) {
  const segments = text.split(/(```[\s\S]*?```)/g);

  return segments.map((segment, idx) => {
    if (segment.startsWith('```') && segment.endsWith('```')) {
      const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
      return (
        <pre
          key={idx}
          className="my-2 p-3 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto border border-slate-800"
        >
          <code>{inner}</code>
        </pre>
      );
    }

    const lines = segment.split('\n');
    return (
      <div key={idx} className="space-y-1.5">
        {lines.map((line, lineIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={lineIdx} className="h-1" />;

          if (trimmed.startsWith('### ')) {
            return (
              <h4 key={lineIdx} className="font-bold text-sm sm:text-base text-indigo-600 dark:text-indigo-300 mt-1">
                {renderInline(trimmed.slice(4))}
              </h4>
            );
          }

          if (trimmed.startsWith('> ')) {
            return (
              <blockquote
                key={lineIdx}
                className="border-l-2 border-indigo-500 pl-3 py-0.5 italic text-slate-600 dark:text-slate-300 bg-indigo-50/40 dark:bg-indigo-950/30 rounded-r"
              >
                {renderInline(trimmed.slice(2))}
              </blockquote>
            );
          }

          if (trimmed.startsWith('- ') || /^\d+\.\s/.test(trimmed)) {
            return (
              <p key={lineIdx} className="pl-2 leading-relaxed">
                {renderInline(trimmed)}
              </p>
            );
          }

          return (
            <p key={lineIdx} className="leading-relaxed">
              {renderInline(line)}
            </p>
          );
        })}
      </div>
    );
  });
}

function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-xs font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

export default function MessageBubble({ message, tutorName, onQuickRate, onOpenRateModal }) {
  const isUser = message.sender === 'user';

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
          isUser
            ? 'bg-slate-700 dark:bg-slate-600 text-white'
            : 'bg-indigo-600 text-white shadow-sm'
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : 'AI'}
      </div>

      <div className={`max-w-[85%] sm:max-w-[75%] space-y-1 ${isUser ? 'items-end flex flex-col' : ''}`}>
        <div
          className={`px-4 py-3 rounded-2xl text-sm shadow-sm ${
            isUser
              ? 'bg-indigo-600 text-white rounded-tr-sm'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-tl-sm'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          ) : (
            renderFormattedContent(message.content)
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>{isUser ? 'You' : tutorName || 'EduMentor AI'}</span>
          <span>·</span>
          <span>{formatTimestamp(message.createdAt)}</span>

          {!isUser && message.metadata?.cached && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-medium">
              <Zap className="w-3 h-3" /> Cached
            </span>
          )}

          {!isUser && message.metadata?.responseTimeMs > 0 && (
            <span>{message.metadata.responseTimeMs}ms</span>
          )}

          {!isUser && (
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => onQuickRate(message._id, true)}
                className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition ${
                  message.rating?.helpful === true ? 'text-emerald-500' : ''
                }`}
                title="Helpful explanation"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onQuickRate(message._id, false)}
                className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition ${
                  message.rating?.helpful === false ? 'text-rose-500' : ''
                }`}
                title="Needs improvement"
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenRateModal(message)}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                title="Detailed rating"
              >
                <Star
                  className={`w-3 h-3 ${
                    message.rating?.score ? 'fill-amber-400 text-amber-400' : ''
                  }`}
                />
                {message.rating?.score ? `${message.rating.score}/5` : 'Rate'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
