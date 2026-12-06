export default function TypingIndicator({ tutorName = 'EduMentor AI' }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
        AI
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{tutorName} is thinking</span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
          </span>
        </div>
      </div>
    </div>
  );
}
