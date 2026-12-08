import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  DjangoLogo,
  FastAPILogo,
  PylimitxMark,
  PythonLogo,
  RedisLogo,
} from './components/TechLogos';
import { CodeBlock } from './components/CodeBlock';
import { RateLimitSimulator } from './components/RateLimitSimulator';
import { McpDocsHub } from './components/McpDocsHub';
import {
  DJANGO_SNIPPETS,
  FASTAPI_SNIPPETS,
  LUA_SCRIPTS,
  PACKAGE_META,
  RESPONSE_EXAMPLES,
  USE_CASES,
} from './data/pylimitxData';

const ROUTES = [
  { id: 'overview', label: 'Overview' },
  { id: 'fastapi', label: 'FastAPI' },
  { id: 'django', label: 'Django' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'algorithms', label: 'Use Cases & Lua' },
  { id: 'mcp', label: 'MCP .md' },
];

function getRouteFromHash() {
  const cleaned = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  return ROUTES.some((r) => r.id === cleaned) ? cleaned : 'overview';
}

export default function App() {
  const [route, setRoute] = useState(getRouteFromHash);
  const [mcpContents, setMcpContents] = useState({ fastapi: '', django: '' });
  const [copiedMcp, setCopiedMcp] = useState(null);

  const [fastapiTab, setFastapiTab] = useState('app');
  const [djangoTab, setDjangoTab] = useState('settings');
  const [algoTab, setAlgoTab] = useState('sliding');
  const [selectedUseCase, setSelectedUseCase] = useState(USE_CASES[0]);

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/mcp/pylimitx-fastapi.md').then((r) => (r.ok ? r.text() : '')),
      fetch('/mcp/pylimitx-django.md').then((r) => (r.ok ? r.text() : '')),
    ])
      .then(([fastapiMd, djangoMd]) => {
        if (!cancelled) {
          setMcpContents({ fastapi: fastapiMd, django: djangoMd });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const navigate = (nextRoute) => {
    setRoute(nextRoute);
    window.location.hash = `#/${nextRoute}`;
  };

  const handleCopyMcp = async (frameworkKey) => {
    let text = mcpContents[frameworkKey];
    if (!text) {
      try {
        const res = await fetch(`/mcp/pylimitx-${frameworkKey}.md`);
        if (res.ok) text = await res.text();
      } catch {
        return;
      }
    }
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMcp(frameworkKey);
      setTimeout(() => setCopiedMcp(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900 relative lg:overflow-hidden">
      {/* Light grid + subtle ambient wash */}
      <div className="pointer-events-none fixed inset-0 bg-grid-pattern opacity-80" />
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[520px] hero-glow" />

      {/* Compact Top Bar */}
      <header className="relative z-30 shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <PylimitxMark className="w-7 h-7" />
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-slate-900">
              pylimitx
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
              v{PACKAGE_META.version}
            </span>
          </button>

          {/* Segmented Single-Page Route Tabs */}
          <nav
            aria-label="Single page views"
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-1"
          >
            {ROUTES.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? item.id === 'fastapi'
                        ? 'bg-white text-teal-700 border border-teal-200 shadow-xs'
                        : item.id === 'django'
                        ? 'bg-white text-emerald-700 border border-emerald-200 shadow-xs'
                        : item.id === 'mcp'
                        ? 'bg-white text-sky-700 border border-sky-200 shadow-xs'
                        : 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* External Links */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <a
              href={PACKAGE_META.pypiUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <span>PyPI</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            <a
              href={PACKAGE_META.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Single-Viewport Workspace */}
      <main className="relative z-10 flex-1 min-h-0 max-w-7xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col">
        {route === 'overview' && (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-3">
            {/* HERO CARD: Big centered "pylimitx" + Python, FastAPI, Django, Redis Logos (Clean, No Code) */}
            <section className="rounded-2xl border border-slate-200 bg-white/95 px-4 sm:px-8 py-5 sm:py-6 shadow-sm shrink-0">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
                {/* Left Tech Pair: Python + FastAPI */}
                <div className="flex items-center gap-3 order-2 lg:order-1">
                  <div className="animate-float-slow flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 shadow-xs">
                    <PythonLogo className="w-9 h-9 sm:w-10 sm:h-10" />
                    <div className="text-left">
                      <div className="font-display font-bold text-xs sm:text-sm text-slate-900">Python</div>
                      <div className="text-[11px] text-sky-700 font-medium">3.11+ Async Core</div>
                    </div>
                  </div>
                  <div className="animate-float-delay-1 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 shadow-xs">
                    <FastAPILogo className="w-9 h-9 sm:w-10 sm:h-10" />
                    <div className="text-left">
                      <div className="font-display font-bold text-xs sm:text-sm text-slate-900">FastAPI</div>
                      <div className="text-[11px] text-teal-700 font-medium">Edge &amp; Per-Route</div>
                    </div>
                  </div>
                </div>

                {/* Big Centered pylimitx Name */}
                <div className="text-center order-1 lg:order-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-[11px] font-medium text-emerald-700 mb-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Distributed Rate Limiting · MIT License · v{PACKAGE_META.version}
                  </div>
                  <h1 className="font-display font-bold tracking-tighter leading-none text-5xl sm:text-6xl xl:text-7xl bg-gradient-to-b from-slate-950 via-slate-800 to-slate-600 bg-clip-text text-transparent select-none">
                    pylimitx
                  </h1>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                    Protect your FastAPI &amp; Django APIs from traffic spikes and abuse with Redis-backed distributed throttling and automatic fail-open protection.
                  </p>
                </div>

                {/* Right Tech Pair: Django + Redis */}
                <div className="flex items-center gap-3 order-3">
                  <div className="animate-float-delay-2 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 shadow-xs">
                    <DjangoLogo className="w-9 h-9 sm:w-10 sm:h-10" />
                    <div className="text-left">
                      <div className="font-display font-bold text-xs sm:text-sm text-slate-900">Django</div>
                      <div className="text-[11px] text-emerald-700 font-medium">Sync &amp; Async Ready</div>
                    </div>
                  </div>
                  <div className="animate-float-delay-3 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 shadow-xs">
                    <RedisLogo className="w-9 h-9 sm:w-10 sm:h-10" />
                    <div className="text-left">
                      <div className="font-display font-bold text-xs sm:text-sm text-slate-900">Redis</div>
                      <div className="text-[11px] text-rose-700 font-medium">Atomic Lua Backend</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Quick Actions */}
              <div className="mt-4 pt-3.5 border-t border-slate-200 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('fastapi')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 font-semibold px-3.5 py-2 text-xs transition-colors cursor-pointer"
                >
                  <FastAPILogo className="w-4 h-4" /> FastAPI Guide
                </button>
                <button
                  type="button"
                  onClick={() => navigate('django')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold px-3.5 py-2 text-xs transition-colors cursor-pointer"
                >
                  <DjangoLogo className="w-4 h-4" /> Django Guide
                </button>
                <button
                  type="button"
                  onClick={() => navigate('simulator')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 text-xs transition-colors cursor-pointer shadow-xs"
                >
                  <Zap className="w-3.5 h-3.5" /> Try Live Simulator
                </button>
                <button
                  type="button"
                  onClick={() => navigate('mcp')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold px-3.5 py-2 text-xs transition-colors cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-sky-600" /> MCP .md Contexts
                </button>
              </div>
            </section>

            {/* MIDDLE 3-COLUMN BENTO: Clean Product Capabilities (No Code Blocks) */}
            <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* FastAPI Card */}
              <div className="rounded-2xl border border-teal-200 bg-white p-5 flex flex-col justify-between min-h-0 shadow-xs">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <FastAPILogo className="w-7 h-7" />
                      <h2 className="font-display font-bold text-slate-900 text-base">FastAPI Protection</h2>
                    </div>
                    <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-full px-2.5 py-0.5">
                      Async ASGI
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Stop excessive traffic at the middleware edge before route logic runs, and layer stricter per-endpoint limits on heavy search, AI, or upload routes.
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>Global app-wide shield + per-route overrides</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>Stricter limit always wins via isolated Redis keys</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>Automatic HTTP 429 &amp; Retry-After headers</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleCopyMcp('fastapi')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 cursor-pointer"
                  >
                    {copiedMcp === 'fastapi' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied FastAPI .md
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy FastAPI .md
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('fastapi')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 hover:text-teal-700 cursor-pointer"
                  >
                    See Setup <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Django Card */}
              <div className="rounded-2xl border border-emerald-200 bg-white p-5 flex flex-col justify-between min-h-0 shadow-xs">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <DjangoLogo className="w-7 h-7" />
                      <h2 className="font-display font-bold text-slate-900 text-base">Django &amp; DRF Ready</h2>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                      WSGI + ASGI
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Configure everything once in Django settings and protect both traditional synchronous views, async views, and Class-Based Views seamlessly.
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Zero-boilerplate settings-driven middleware</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Works across sync FBV, async views &amp; CBVs</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Proxy-aware client IP detection out of the box</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleCopyMcp('django')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-900 cursor-pointer"
                  >
                    {copiedMcp === 'django' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied Django .md
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Django .md
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('django')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 hover:text-emerald-700 cursor-pointer"
                  >
                    See Setup <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Redis + Algorithms + Circuit Breaker Card */}
              <div className="rounded-2xl border border-rose-200 bg-white p-5 flex flex-col justify-between min-h-0 shadow-xs">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <RedisLogo className="w-7 h-7" />
                      <h2 className="font-display font-bold text-slate-900 text-base">Redis &amp; Resilience</h2>
                    </div>
                    <span className="text-[11px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-full px-2.5 py-0.5">
                      Zero-Downtime
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="font-semibold text-emerald-700">Sliding Window</div>
                      <div className="text-slate-600 mt-1 leading-snug">
                        Tracks exact request timestamps with zero boundary spikes.
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="font-semibold text-amber-700">Token Bucket</div>
                      <div className="text-slate-600 mt-1 leading-snug">
                        Supports instant traffic bursts while keeping a steady refill rate.
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5 text-xs text-slate-700">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-900">Fail-Open Circuit Breaker:</strong> If Redis disconnects, traffic stays online automatically and probes recovery every 30s.
                    </span>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Horizontal scale across pods</span>
                  <button
                    type="button"
                    onClick={() => navigate('algorithms')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 hover:text-rose-700 cursor-pointer"
                  >
                    How It Works <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* BOTTOM STRIP: Plain-English Use Cases + Separate MCP .md Copy Pills */}
            <section className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shrink-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 shadow-xs">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 shrink-0 flex items-center gap-1.5 mr-1">
                    <Layers className="w-3.5 h-3.5" /> Use Cases:
                  </span>
                  {USE_CASES.map((uc) => {
                    const active = selectedUseCase.id === uc.id;
                    return (
                      <button
                        key={uc.id}
                        type="button"
                        onClick={() => setSelectedUseCase(uc)}
                        className={`rounded-lg px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-slate-100 text-slate-600 border border-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {uc.title}
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs text-slate-600 truncate">
                  <span className="font-semibold text-slate-800 mr-1.5">{selectedUseCase.tag}:</span>
                  <span>{selectedUseCase.description}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 pt-2 lg:pt-0 lg:pl-4">
                <span className="text-[11px] font-medium text-slate-500">Copy MCP .md:</span>
                <button
                  type="button"
                  onClick={() => handleCopyMcp('fastapi')}
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 text-[11px] font-semibold text-teal-800 cursor-pointer"
                >
                  {copiedMcp === 'fastapi' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> FastAPI .md
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyMcp('django')}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 cursor-pointer"
                >
                  {copiedMcp === 'django' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Django .md
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ROUTE 2: FASTAPI DEDICATED VIEW */}
        {route === 'fastapi' && (
          <div className="flex-1 min-h-0 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <FastAPILogo className="w-7 h-7" />
                <h2 className="font-display text-xl font-bold text-slate-900">FastAPI Rate Limiting Guide</h2>
                <span className="font-mono text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-full px-2.5 py-0.5">
                  uv add &quot;pylimitx[fastapi]&quot;
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyMcp('fastapi')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 text-xs font-semibold text-teal-800 cursor-pointer"
              >
                {copiedMcp === 'fastapi' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied pylimitx-fastapi.md
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy pylimitx-fastapi.md
                  </>
                )}
              </button>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 flex flex-col gap-2 min-h-0">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 self-start shrink-0">
                  {[
                    { id: 'app', label: 'main.py (Middleware + @rate_limit)' },
                    { id: 'direct', label: 'dependencies.py (API Key Quota)' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFastapiTab(t.id)}
                      className={`rounded-md px-3 py-1 text-xs font-mono font-medium cursor-pointer ${
                        fastapiTab === t.id
                          ? 'bg-white text-teal-800 border border-teal-200 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <CodeBlock
                  className="flex-1 min-h-0"
                  filename={fastapiTab === 'app' ? 'main.py' : 'dependencies.py'}
                  code={fastapiTab === 'app' ? FASTAPI_SNIPPETS.fullApp : FASTAPI_SNIPPETS.directLimiter}
                />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-auto">
                <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-5 space-y-3">
                  <h3 className="font-display font-bold text-slate-900 text-base">Critical FastAPI Rules</h3>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                    <li>
                      <strong className="text-teal-800 font-mono">1. Middleware First:</strong> Register{' '}
                      <code className="font-mono text-slate-900 font-semibold">RateLimitMiddleware</code> before defining routes.
                    </li>
                    <li>
                      <strong className="text-teal-800 font-mono">2. app.state Limiter:</strong> Attach{' '}
                      <code className="font-mono text-slate-900 font-semibold">app.state.pylimitx_limiter = RateLimiter(redis=redis)</code>{' '}
                      for <code className="font-mono">@rate_limit</code> decorators.
                    </li>
                    <li>
                      <strong className="text-teal-800 font-mono">3. Request Parameter:</strong> Decorated endpoints must include{' '}
                      <code className="font-mono text-slate-900 font-semibold">request: Request</code>.
                    </li>
                    <li>
                      <strong className="text-teal-800 font-mono">4. Priority Rule:</strong> Global middleware uses key{' '}
                      <code className="font-mono">pylimitx:global:{'{ip}'}</code>; decorator uses{' '}
                      <code className="font-mono">pylimitx:{'{METHOD}_{path}:{ip}'}</code>. The stricter limit always wins.
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 shadow-xs">
                  <h4 className="font-display font-bold text-slate-900 text-sm">FastAPI Exports</h4>
                  <pre className="font-mono text-xs text-teal-800 bg-slate-50 p-3 rounded-xl border border-slate-200 overflow-x-auto">
                    <code>{`from pylimitx import (
    RateLimiter,
    RateLimitMiddleware,
    rate_limit,
    RateLimitExceeded,
)`}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ROUTE 3: DJANGO DEDICATED VIEW */}
        {route === 'django' && (
          <div className="flex-1 min-h-0 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <DjangoLogo className="w-7 h-7" />
                <h2 className="font-display text-xl font-bold text-slate-900">Django &amp; DRF Rate Limiting Guide</h2>
                <span className="font-mono text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                  uv add &quot;pylimitx[django]&quot;
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyMcp('django')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 cursor-pointer"
              >
                {copiedMcp === 'django' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied pylimitx-django.md
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy pylimitx-django.md
                  </>
                )}
              </button>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 flex flex-col gap-2 min-h-0">
                <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100 p-1 self-start shrink-0">
                  {[
                    { id: 'settings', label: 'settings.py' },
                    { id: 'views', label: 'views.py (Sync, Async & CBV)' },
                    { id: 'middleware', label: 'myapp/middleware.py' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDjangoTab(t.id)}
                      className={`rounded-md px-3 py-1 text-xs font-mono font-medium cursor-pointer ${
                        djangoTab === t.id
                          ? 'bg-white text-emerald-800 border border-emerald-200 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <CodeBlock
                  className="flex-1 min-h-0"
                  filename={
                    djangoTab === 'settings'
                      ? 'settings.py'
                      : djangoTab === 'views'
                      ? 'views.py'
                      : 'myapp/middleware.py'
                  }
                  code={
                    djangoTab === 'settings'
                      ? DJANGO_SNIPPETS.settings
                      : djangoTab === 'views'
                      ? DJANGO_SNIPPETS.viewsAndUrls
                      : DJANGO_SNIPPETS.attachLimiter
                  }
                />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-auto">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-3">
                  <h3 className="font-display font-bold text-slate-900 text-base">Critical Django Rules</h3>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                    <li>
                      <strong className="text-emerald-800 font-mono">1. Early MIDDLEWARE:</strong> Place right after{' '}
                      <code className="font-mono text-slate-900 font-semibold">SecurityMiddleware</code> so 429s bypass sessions &amp; CSRF.
                    </li>
                    <li>
                      <strong className="text-emerald-800 font-mono">2. DjangoReadyMiddleware:</strong> Use{' '}
                      <code className="font-mono text-slate-900 font-semibold break-all">
                        pylimitx.integrations.django.ready_middleware.RateLimitMiddleware
                      </code>{' '}
                      to read all 9 <code className="font-mono">RATE_LIMIT_CONFIG</code> keys automatically.
                    </li>
                    <li>
                      <strong className="text-emerald-800 font-mono">3. Sync + Async Views:</strong> Both middleware and{' '}
                      <code className="font-mono text-slate-900 font-semibold">@django_rate_limit</code> auto-detect coroutines for WSGI &amp; ASGI.
                    </li>
                    <li>
                      <strong className="text-emerald-800 font-mono">4. Decorator Hook:</strong> Attach{' '}
                      <code className="font-mono text-slate-900 font-semibold">request.pylimitx_limiter</code> for per-view{' '}
                      <code className="font-mono">@django_rate_limit</code> overrides.
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 shadow-xs">
                  <h4 className="font-display font-bold text-slate-900 text-sm">Django Exports</h4>
                  <pre className="font-mono text-xs text-emerald-800 bg-slate-50 p-3 rounded-xl border border-slate-200 overflow-x-auto">
                    <code>{`from pylimitx import (
    RateLimiter,
    django_rate_limit,
    DjangoRateLimitMiddleware,
    DjangoReadyMiddleware,
)`}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ROUTE 4: INTERACTIVE SIMULATOR */}
        {route === 'simulator' && <RateLimitSimulator />}

        {/* ROUTE 5: USE CASES, LUA ALGORITHMS & HEADERS */}
        {route === 'algorithms' && (
          <div className="flex-1 min-h-0 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider text-rose-700 font-medium">
                  <Lock className="w-3 h-3" /> Use Cases, Lua &amp; Headers
                </span>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  Production Use Cases &amp; Atomic Redis Lua Implementation
                </h2>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                {[
                  { id: 'sliding', label: 'sliding_window.lua' },
                  { id: 'bucket', label: 'token_bucket.lua' },
                  { id: 'headers', label: '200 & 429 Headers' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAlgoTab(t.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-mono font-medium cursor-pointer ${
                      algoTab === t.id
                        ? 'bg-white text-rose-700 border border-rose-200 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* 6 Use Cases Compact Grid */}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-auto pr-1">
                {USE_CASES.map((uc) => (
                  <div
                    key={uc.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between shadow-xs"
                  >
                    <div>
                      <span className="inline-block rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
                        {uc.tag}
                      </span>
                      <h3 className="mt-2 font-display font-bold text-sm text-slate-900">{uc.title}</h3>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{uc.description}</p>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-slate-200 font-mono text-[10px] text-sky-700 font-medium break-words">
                      {uc.codeHint}
                    </div>
                  </div>
                ))}
              </div>

              {/* Right Lua / Response Panel */}
              <div className="lg:col-span-6 flex flex-col min-h-0">
                {algoTab === 'headers' ? (
                  <div className="flex-1 min-h-0 flex flex-col gap-3">
                    <CodeBlock
                      className="flex-1 min-h-0"
                      language="http"
                      filename="Allowed Request (HTTP 200)"
                      code={RESPONSE_EXAMPLES.allowedHeaders}
                    />
                    <CodeBlock
                      className="flex-1 min-h-0"
                      language="http"
                      filename="Blocked Request (HTTP 429)"
                      code={RESPONSE_EXAMPLES.blockedResponse}
                    />
                  </div>
                ) : (
                  <CodeBlock
                    className="flex-1 min-h-0"
                    language="lua"
                    filename={
                      algoTab === 'sliding'
                        ? 'pylimitx/algorithms/sliding_window.lua'
                        : 'pylimitx/algorithms/token_bucket.lua'
                    }
                    code={algoTab === 'sliding' ? LUA_SCRIPTS.slidingWindow : LUA_SCRIPTS.tokenBucket}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* ROUTE 6: SEPARATE COPY-ONLY MCP .MD VIEWER */}
        {route === 'mcp' && <McpDocsHub contents={mcpContents} />}
      </main>
    </div>
  );
}
