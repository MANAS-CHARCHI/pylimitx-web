import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CodeBlock({
  code,
  filename,
  language = 'python',
  compact = false,
  className = '',
  preClassName = '',
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className={`flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-200 bg-slate-100/80 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
          {filename && (
            <span className="font-mono text-[11px] text-slate-700 font-medium tracking-tight truncate">
              {filename}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 hidden sm:inline">
            {language}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-slate-500" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre
        className={`overflow-auto font-mono text-[12px] leading-relaxed text-slate-800 bg-slate-50/60 flex-1 min-h-0 ${
          compact ? 'p-3' : 'p-4'
        } ${preClassName}`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
