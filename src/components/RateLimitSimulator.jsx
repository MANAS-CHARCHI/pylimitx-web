import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, RotateCcw, Send, ShieldCheck, Zap } from 'lucide-react';

const FAILURE_THRESHOLD = 3;
const RECOVERY_SECONDS = 10;

export function RateLimitSimulator() {
  const [framework, setFramework] = useState('fastapi');
  const [algorithm, setAlgorithm] = useState('sliding_window');
  const [limit, setLimit] = useState(5);
  const [windowSec, setWindowSec] = useState(15);
  const [bucketCapacity, setBucketCapacity] = useState(8);
  const [redisDown, setRedisDown] = useState(false);
  const [failOpen, setFailOpen] = useState(true);

  const [timestamps, setTimestamps] = useState([]);
  const [tokens, setTokens] = useState(8);
  const lastRefillRef = useRef(Date.now());
  const [failures, setFailures] = useState(0);
  const [circuitState, setCircuitState] = useState('CLOSED');
  const [openUntil, setOpenUntil] = useState(null);
  const [logs, setLogs] = useState([]);
  const [now, setNow] = useState(Date.now());

  const refillRate = useMemo(() => Number((limit / windowSec).toFixed(2)), [limit, windowSec]);

  useEffect(() => {
    lastRefillRef.current = Date.now();
    const timer = setInterval(() => {
      const current = Date.now();
      const elapsed = Math.max(0, (current - lastRefillRef.current) / 1000);
      lastRefillRef.current = current;
      setNow(current);
      setTimestamps((prev) => prev.filter((ts) => current - ts < windowSec * 1000));
      setTokens((prev) => Math.min(bucketCapacity, prev + elapsed * refillRate));
    }, 250);
    return () => clearInterval(timer);
  }, [windowSec, bucketCapacity, refillRate]);

  const resetAll = () => {
    setRedisDown(false);
    setFailOpen(true);
    setTimestamps([]);
    setTokens(bucketCapacity);
    lastRefillRef.current = Date.now();
    setFailures(0);
    setCircuitState('CLOSED');
    setOpenUntil(null);
    setLogs([]);
  };

  const handleAlgorithmSwitch = (algo) => {
    setAlgorithm(algo);
    setTimestamps([]);
    setTokens(bucketCapacity);
    lastRefillRef.current = Date.now();
  };

  const handleToggleRedis = () => {
    setRedisDown((prev) => !prev);
  };

  const simulateRequest = (count = 1) => {
    const baseNow = Date.now();
    let localTs = [...timestamps].filter((ts) => baseNow - ts < windowSec * 1000);
    let localTokens = tokens;
    let localFailures = failures;
    let localCircuit = circuitState;
    let localOpenUntil = openUntil;
    const newEntries = [];

    for (let i = 0; i < count; i += 1) {
      const tsNow = baseNow + i;
      const route = framework === 'fastapi' ? 'GET /api/search' : 'GET /search/';
      const redisKey =
        algorithm === 'token_bucket'
          ? `pylimitx:tb:${route.replace(' ', '_')}:127.0.0.1`
          : `pylimitx:${route.replace(' ', '_')}:127.0.0.1`;

      if (localCircuit === 'OPEN') {
        if (localOpenUntil && tsNow >= localOpenUntil) {
          localCircuit = 'HALF_OPEN';
        } else {
          const allowed = failOpen;
          newEntries.push({
            id: `${tsNow}-${Math.random()}`,
            time: new Date().toLocaleTimeString(),
            status: allowed ? 200 : 429,
            remaining: allowed ? -1 : 0,
            limit: allowed ? limit : 0,
            retryAfter: allowed ? null : 60,
            circuit: localCircuit,
            key: redisKey,
            note: allowed
              ? 'Circuit OPEN -> skipped Redis, fail_open=True allowed'
              : 'Circuit OPEN -> skipped Redis, fail_open=False blocked',
          });
          continue;
        }
      }

      if (redisDown) {
        if (localCircuit === 'HALF_OPEN') {
          localCircuit = 'OPEN';
          localFailures = FAILURE_THRESHOLD;
          localOpenUntil = tsNow + RECOVERY_SECONDS * 1000;
        } else {
          localFailures = Math.min(FAILURE_THRESHOLD, localFailures + 1);
          if (localFailures >= FAILURE_THRESHOLD) {
            localCircuit = 'OPEN';
            localOpenUntil = tsNow + RECOVERY_SECONDS * 1000;
          }
        }
        const allowed = failOpen;
        newEntries.push({
          id: `${tsNow}-${Math.random()}`,
          time: new Date().toLocaleTimeString(),
          status: allowed ? 200 : 429,
          remaining: allowed ? -1 : 0,
          limit: allowed ? limit : 0,
          retryAfter: allowed ? null : 60,
          circuit: localCircuit,
          key: redisKey,
          note:
            localCircuit === 'OPEN'
              ? `Redis failed (${localFailures}/${FAILURE_THRESHOLD}) -> Circuit OPEN (${
                  allowed ? 'fail_open' : 'blocked'
                })`
              : `Redis failed (${localFailures}/${FAILURE_THRESHOLD}) -> ${
                  allowed ? 'fail_open=True allowed' : 'fail_open=False blocked'
                }`,
        });
        continue;
      }

      if (localCircuit !== 'CLOSED' || localFailures > 0) {
        localCircuit = 'CLOSED';
        localFailures = 0;
        localOpenUntil = null;
      }

      if (algorithm === 'sliding_window') {
        if (localTs.length >= limit) {
          const oldest = localTs[0];
          const retryAfter = Math.max(1, Math.ceil((windowSec * 1000 - (tsNow - oldest)) / 1000));
          newEntries.push({
            id: `${tsNow}-${Math.random()}`,
            time: new Date().toLocaleTimeString(),
            status: 429,
            remaining: 0,
            limit,
            retryAfter,
            circuit: localCircuit,
            key: redisKey,
            note: `ZCARD=${localTs.length} >= limit(${limit}) -> HTTP 429`,
          });
        } else {
          localTs.push(tsNow);
          const rem = limit - localTs.length;
          newEntries.push({
            id: `${tsNow}-${Math.random()}`,
            time: new Date().toLocaleTimeString(),
            status: 200,
            remaining: rem,
            limit,
            retryAfter: null,
            circuit: localCircuit,
            key: redisKey,
            note: `ZADD ${tsNow} -> ${rem} remaining`,
          });
        }
      } else {
        if (localTokens < 1) {
          const retryAfter = Math.max(1, Math.ceil((1 - localTokens) / refillRate));
          newEntries.push({
            id: `${tsNow}-${Math.random()}`,
            time: new Date().toLocaleTimeString(),
            status: 429,
            remaining: 0,
            limit: bucketCapacity,
            retryAfter,
            circuit: localCircuit,
            key: redisKey,
            note: `tokens=${localTokens.toFixed(2)} < 1 -> HTTP 429`,
          });
        } else {
          localTokens -= 1;
          const rem = Math.floor(localTokens);
          newEntries.push({
            id: `${tsNow}-${Math.random()}`,
            time: new Date().toLocaleTimeString(),
            status: 200,
            remaining: rem,
            limit: bucketCapacity,
            retryAfter: null,
            circuit: localCircuit,
            key: redisKey,
            note: `RedisLock + HMSET -> ${rem} tokens left`,
          });
        }
      }
    }

    setTimestamps(localTs);
    setTokens(localTokens);
    lastRefillRef.current = Date.now();
    setFailures(localFailures);
    setCircuitState(localCircuit);
    setOpenUntil(localOpenUntil);
    setLogs((prev) => [...newEntries.reverse(), ...prev].slice(0, 12));
  };

  const activeTimestamps = timestamps.filter((ts) => now - ts < windowSec * 1000);
  const activeCount = activeTimestamps.length;
  const oldestResetSec =
    activeTimestamps.length > 0
      ? Math.max(1, Math.ceil((windowSec * 1000 - (now - activeTimestamps[0])) / 1000))
      : 0;

  const maxUnits = algorithm === 'sliding_window' ? limit : bucketCapacity;
  const remainingUnits =
    algorithm === 'sliding_window' ? Math.max(0, limit - activeCount) : Math.floor(tokens);
  const fillPct = Math.min(100, Math.round((remainingUnits / Math.max(1, maxUnits)) * 100));
  const latest = logs[0];

  const openRetrySec =
    circuitState === 'OPEN' && openUntil ? Math.max(0, Math.ceil((openUntil - now) / 1000)) : 0;
  const isCircuitOpen = circuitState === 'OPEN';
  const displayCircuitState =
    circuitState === 'OPEN' && openUntil && now >= openUntil ? 'HALF_OPEN (ready)' : circuitState;

  const decoratorPreview =
    algorithm === 'sliding_window'
      ? framework === 'fastapi'
        ? `@rate_limit(limit=${limit}, window=${windowSec})`
        : `@django_rate_limit(limit=${limit}, window=${windowSec})`
      : framework === 'fastapi'
      ? `@rate_limit(limit=${limit}, window=${windowSec}, algorithm="token_bucket", bucket_capacity=${bucketCapacity}, refill_rate=${refillRate})`
      : `@django_rate_limit(limit=${limit}, window=${windowSec}, algorithm="token_bucket", bucket_capacity=${bucketCapacity}, refill_rate=${refillRate})`;

  return (
    <div className="h-full min-h-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider text-emerald-700 font-medium">
            <Activity className="w-3 h-3" /> Interactive Simulator
          </span>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
            Sliding Window, Token Bucket &amp; Circuit Breaker Sandbox
          </h2>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shadow-xs"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Controls Column */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between gap-3 overflow-auto shadow-sm">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                  Framework
                </label>
                <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 border border-slate-200">
                  {['fastapi', 'django'].map((fw) => (
                    <button
                      key={fw}
                      type="button"
                      onClick={() => setFramework(fw)}
                      className={`rounded-md py-1 text-xs font-semibold capitalize transition-all cursor-pointer ${
                        framework === fw
                          ? fw === 'fastapi'
                            ? 'bg-white text-teal-700 border border-teal-200 shadow-xs'
                            : 'bg-white text-emerald-700 border border-emerald-200 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {fw}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                  Algorithm
                </label>
                <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 border border-slate-200">
                  {[
                    { id: 'sliding_window', label: 'Sliding' },
                    { id: 'token_bucket', label: 'Bucket' },
                  ].map((alg) => (
                    <button
                      key={alg.id}
                      type="button"
                      onClick={() => handleAlgorithmSwitch(alg.id)}
                      className={`rounded-md py-1 text-xs font-semibold transition-all cursor-pointer ${
                        algorithm === alg.id
                          ? 'bg-white text-sky-700 border border-sky-200 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {alg.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-mono font-medium">limit</span>
                  <span className="font-mono text-emerald-700 font-semibold">{limit} req</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="15"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-mono font-medium">window (seconds)</span>
                  <span className="font-mono text-sky-700 font-semibold">{windowSec}s</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="30"
                  step="5"
                  value={windowSec}
                  onChange={(e) => setWindowSec(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>

              {algorithm === 'token_bucket' && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-700 font-mono font-medium">
                      bucket_capacity <span className="text-slate-500">(refill: {refillRate}/s)</span>
                    </span>
                    <span className="font-mono text-amber-700 font-semibold">{bucketCapacity} tokens</span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="20"
                    value={bucketCapacity}
                    onChange={(e) => {
                      const nextCap = Number(e.target.value);
                      setBucketCapacity(nextCap);
                      setTokens((prev) => Math.min(nextCap, prev));
                    }}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-700 font-medium flex items-center gap-1.5">
                  <AlertTriangle className={`w-3.5 h-3.5 ${redisDown ? 'text-rose-600' : 'text-slate-400'}`} />
                  Simulate Redis Outage
                </span>
                <button
                  type="button"
                  onClick={handleToggleRedis}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                    redisDown
                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}
                >
                  {redisDown ? 'Redis DOWN' : 'Redis ONLINE'}
                </button>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 font-mono">fail_open={String(failOpen)}</span>
                <button
                  type="button"
                  onClick={() => setFailOpen((v) => !v)}
                  className="text-sky-700 hover:text-sky-900 underline underline-offset-2 font-mono font-medium cursor-pointer"
                >
                  Toggle fail_open
                </button>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs font-mono">
                <span className="text-slate-600">CircuitBreaker:</span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    displayCircuitState === 'CLOSED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : displayCircuitState === 'OPEN'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {displayCircuitState} ({failures}/{FAILURE_THRESHOLD})
                  {circuitState === 'OPEN' && openRetrySec > 0 ? ` · ${openRetrySec}s` : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <button
              type="button"
              onClick={() => simulateRequest(1)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-3 text-sm transition-colors cursor-pointer shadow-sm"
            >
              <Send className="w-4 h-4" /> Send Request
            </button>
            <button
              type="button"
              onClick={() => simulateRequest(5)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold py-2.5 px-3 text-sm transition-colors cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-600" /> Burst 5×
            </button>
          </div>
        </div>

        {/* Live Telemetry Column */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col gap-3 min-h-0 shadow-sm">
          <div className="shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  {isCircuitOpen
                    ? 'Circuit Breaker Active'
                    : algorithm === 'sliding_window'
                    ? 'Sliding Window Capacity'
                    : 'Token Bucket Fill'}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    {isCircuitOpen
                      ? failOpen
                        ? 'FAIL-OPEN'
                        : 'BLOCKED'
                      : `${remainingUnits} / ${maxUnits}`}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    {isCircuitOpen
                      ? failOpen
                        ? 'circuit open — allowing traffic'
                        : 'circuit open — returning 429'
                      : algorithm === 'sliding_window'
                      ? activeCount > 0
                        ? `requests remaining (next expiry ${oldestResetSec}s)`
                        : 'requests remaining'
                      : 'tokens available'}
                  </span>
                </div>
              </div>
              <div className="text-right font-mono text-xs max-w-full sm:max-w-[300px]">
                <div className="text-slate-500 text-[10px] uppercase">Decorator Syntax</div>
                <code className="text-emerald-700 font-semibold text-[11px] break-all">{decoratorPreview}</code>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  isCircuitOpen
                    ? failOpen
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                    : fillPct > 40
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    : fillPct > 0
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${isCircuitOpen ? 100 : fillPct}%` }}
              />
            </div>

            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs">
              <div className="flex items-center justify-between text-slate-600 pb-1.5 mb-1.5 border-b border-slate-200">
                <span className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Latest Response Headers
                </span>
                {latest && (
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      latest.status === 200
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    HTTP {latest.status}
                  </span>
                )}
              </div>
              {latest ? (
                <div className="space-y-0.5 text-slate-700">
                  <div className="text-slate-500 truncate">Redis Key: {latest.key}</div>
                  {latest.remaining !== -1 ? (
                    <div className="flex flex-wrap gap-x-5 gap-y-0.5">
                      <span>X-RateLimit-Limit: {latest.limit}</span>
                      <span>X-RateLimit-Remaining: {latest.remaining}</span>
                      {latest.retryAfter && (
                        <span className="text-rose-700 font-semibold">Retry-After: {latest.retryAfter}</span>
                      )}
                    </div>
                  ) : (
                    <div className="text-amber-700 font-medium">
                      # fail_open=True — headers omitted (remaining=-1), traffic allowed
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-slate-500">
                  Click &quot;Send Request&quot; or &quot;Burst 5×&quot; to inspect Redis Lua execution &amp; headers.
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5 shrink-0">
              Recent Execution Trace
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
              {logs.length === 0 ? (
                <div className="h-full min-h-[90px] flex items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3 text-center text-xs text-slate-500 font-mono">
                  No simulated traffic yet.
                </div>
              ) : (
                logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                          entry.status === 200
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="text-slate-700">{entry.note}</span>
                    </div>
                    <span className="text-slate-400 text-[11px]">{entry.time}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
