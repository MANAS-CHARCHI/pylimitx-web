import React, { useState } from 'react';
import { Check, Copy, FileCode2, FileText, Sparkles } from 'lucide-react';
import { DjangoLogo, FastAPILogo } from './TechLogos';

const MCP_FILES = {
  fastapi: {
    id: 'fastapi',
    title: 'FastAPI MCP Context',
    filename: 'pylimitx-fastapi.md',
    badge: 'FastAPI · Async · Uvicorn',
    summary:
      'Starlette RateLimitMiddleware ordering rules, app.state.pylimitx_limiter setup, @rate_limit signatures, priority logic, and custom API-key RateLimiter recipes.',
  },
  django: {
    id: 'django',
    title: 'Django MCP Context',
    filename: 'pylimitx-django.md',
    badge: 'Django · DRF · WSGI/ASGI',
    summary:
      'RATE_LIMIT_CONFIG dictionary, DjangoReadyMiddleware vs DjangoRateLimitMiddleware, sync/async @django_rate_limit views & CBVs, and request.pylimitx_limiter injection.',
  },
};

export function McpDocsHub({ contents = { fastapi: '', django: '' } }) {
  const [activeTab, setActiveTab] = useState('fastapi');
  const [copiedId, setCopiedId] = useState(null);

  const activeMeta = MCP_FILES[activeTab];
  const activeMarkdown = contents[activeTab] || 'Loading markdown...';

  const handleCopy = async (id) => {
    const text = contents[id];
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider text-sky-700 font-medium">
            <Sparkles className="w-3 h-3" /> MCP &amp; AI Context Files
          </span>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
            Copy Separate <code className="text-emerald-700 font-mono">.md</code> Contexts for FastAPI &amp; Django
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy('fastapi')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors cursor-pointer"
          >
            {copiedId === 'fastapi' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied FastAPI .md
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy pylimitx-fastapi.md
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('django')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors cursor-pointer"
          >
            {copiedId === 'django' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied Django .md
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy pylimitx-django.md
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Sidebar Selector */}
        <div className="lg:col-span-4 flex flex-col gap-3 min-h-0">
          {Object.values(MCP_FILES).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveTab(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveTab(item.id);
                }}
                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer shadow-xs ${
                  isActive
                    ? item.id === 'fastapi'
                      ? 'border-teal-400 bg-teal-50/70'
                      : 'border-emerald-400 bg-emerald-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {item.id === 'fastapi' ? (
                      <FastAPILogo className="w-8 h-8 shrink-0" />
                    ) : (
                      <DjangoLogo className="w-8 h-8 shrink-0" />
                    )}
                    <div>
                      <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                        {item.title}
                      </h3>
                      <div className="text-[11px] font-mono text-slate-500">{item.filename}</div>
                    </div>
                  </div>
                  <FileCode2
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                </div>
                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">{item.summary}</p>
              </div>
            );
          })}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 mt-auto shadow-xs">
            <div className="text-xs font-semibold text-slate-900 mb-1">
              Ready for Cursor, Claude &amp; MCP
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Copy either <code className="font-mono text-teal-700">pylimitx-fastapi.md</code> or{' '}
              <code className="font-mono text-emerald-700">pylimitx-django.md</code> directly into your AI
              instructions, MCP prompt context, or <code className="font-mono text-slate-800">.cursorrules</code>.
            </p>
          </div>
        </div>

        {/* Right Markdown Viewer */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col min-h-0 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 bg-slate-100/80 shrink-0">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              <span className="font-mono text-xs text-slate-800 font-semibold">{activeMeta.filename}</span>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(activeTab)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {copiedId === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied to Clipboard</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Full Markdown</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 flex-1 min-h-0 overflow-auto font-mono text-[12px] leading-relaxed text-slate-800 bg-slate-50/50 whitespace-pre-wrap">
            {activeMarkdown}
          </pre>
        </div>
      </div>
    </div>
  );
}
