export const PACKAGE_META = {
  name: 'pylimitx',
  version: '0.1.3',
  python: '>=3.11',
  license: 'MIT',
  pypiUrl: 'https://pypi.org/project/pylimitx/',
  githubUrl: 'https://github.com/MANAS-CHARCHI/pylimitx',
  redisDefaultUrl: 'redis://localhost:6379',
};

export const INSTALL_COMMANDS = {
  uv: {
    fastapi: 'uv add "pylimitx[fastapi]"',
    django: 'uv add "pylimitx[django]"',
  },
  pip: {
    fastapi: 'pip install "pylimitx[fastapi]"',
    django: 'pip install "pylimitx[django]"',
  },
};

export const REDIS_DOCKER_CMD = `docker run -d -p 6379:6379 redis:latest
redis-cli ping  # -> PONG`;

export const FASTAPI_SNIPPETS = {
  fullApp: `from fastapi import FastAPI, Request, UploadFile
from redis.asyncio import Redis
from pylimitx import RateLimiter, RateLimitMiddleware, rate_limit

app = FastAPI()

# Step 1: Async Redis + app.state limiter (required for @rate_limit)
redis = Redis.from_url("redis://localhost:6379", decode_responses=True)
app.state.pylimitx_limiter = RateLimiter(
    redis=redis,
    fail_open=True,
    failure_threshold=3,
    recovery_timeout=30,
)

# Step 2: Add global middleware BEFORE defining routes
app.add_middleware(
    RateLimitMiddleware,
    redis_url="redis://localhost:6379",
    limit=100,
    window=60,
    algorithm="sliding_window",
)

# Step 3: Per-route overrides (stricter limit always wins)
@app.get("/api/search")
@rate_limit(limit=10, window=60, algorithm="sliding_window")
async def search(request: Request, q: str = ""):
    return {"query": q, "results": []}

@app.post("/api/upload")
@rate_limit(
    limit=10,
    window=60,
    algorithm="token_bucket",
    bucket_capacity=30,   # Burst up to 30 uploads
    refill_rate=10 / 60,  # Refill 10 per minute
)
async def upload(request: Request, file: UploadFile):
    return {"uploaded": True, "filename": file.filename}`,

  directLimiter: `from fastapi import Depends, HTTPException, Header
from pylimitx import RateLimitExceeded

async def api_key_guard(x_api_key: str = Header(...)):
    try:
        return await app.state.pylimitx_limiter.check(
            namespace="api_key",
            identifier=x_api_key,
            limit=500,
            window=60,
            algorithm="token_bucket",
            bucket_capacity=100,
            refill_rate=500 / 60,
        )
    except RateLimitExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail={"detail": "Rate limit exceeded", "retry_after": exc.retry_after},
            headers={
                "X-RateLimit-Limit": str(exc.limit),
                "X-RateLimit-Remaining": "0",
                "Retry-After": str(exc.retry_after),
            },
        )`,
};

export const DJANGO_SNIPPETS = {
  settings: `# settings.py
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    # Place EARLY so 429 returns before sessions/CSRF/views run
    "pylimitx.integrations.django.ready_middleware.RateLimitMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
]

RATE_LIMIT_CONFIG = {
    "REDIS_URL": "redis://localhost:6379",
    "LIMIT": 100,
    "WINDOW": 60,
    "ALGORITHM": "sliding_window",  # or "token_bucket"
    # "BUCKET_CAPACITY": 200,
    # "REFILL_RATE": 100 / 60,
    "FAIL_OPEN": True,
    "FAILURE_THRESHOLD": 3,
    "RECOVERY_TIMEOUT": 30,
}`,

  viewsAndUrls: `# views.py — Sync FBV, Async FBV & Class-Based Views
from django.http import HttpResponse, JsonResponse
from django.views import View
from pylimitx import django_rate_limit

@django_rate_limit(limit=20, window=60)
def search_view(request):
    return JsonResponse({"results": []})

@django_rate_limit(
    limit=10,
    window=60,
    algorithm="token_bucket",
    bucket_capacity=25,
    refill_rate=10 / 60,
)
async def ai_generate_view(request):
    return JsonResponse({"status": "generated"})

class ExportView(View):
    @django_rate_limit(limit=5, window=3600)
    def post(self, request):
        return HttpResponse("Exporting...")`,

  attachLimiter: `# myapp/middleware.py (needed if using @django_rate_limit decorators)
from django.conf import settings
from redis.asyncio import Redis
from pylimitx import RateLimiter

_cfg = getattr(settings, "RATE_LIMIT_CONFIG", {})
_redis = Redis.from_url(_cfg.get("REDIS_URL", "redis://localhost:6379"), decode_responses=True)
_limiter = RateLimiter(
    redis=_redis,
    fail_open=_cfg.get("FAIL_OPEN", True),
    failure_threshold=_cfg.get("FAILURE_THRESHOLD", 3),
    recovery_timeout=_cfg.get("RECOVERY_TIMEOUT", 30),
)

class AttachPyLimitXMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.pylimitx_limiter = _limiter
        return self.get_response(request)`,
};

export const LUA_SCRIPTS = {
  slidingWindow: `-- pylimitx/algorithms/sliding_window.lua
local key        = KEYS[1]
local limit      = tonumber(ARGV[1])
local window_sec = tonumber(ARGV[2])
local now_ms     = tonumber(ARGV[3])
local request_id = ARGV[4]

local cutoff = now_ms - (window_sec * 1000)
redis.call('ZREMRANGEBYSCORE', key, 0, cutoff)

local count = redis.call('ZCARD', key)
if count >= limit then
    local ttl = redis.call('PTTL', key)
    return {0, 0, ttl}
end

redis.call('ZADD', key, now_ms, request_id)
redis.call('EXPIRE', key, window_sec)
return {1, limit - count - 1, -1}`,

  tokenBucket: `-- pylimitx/algorithms/token_bucket.lua
local key         = KEYS[1]
local capacity    = tonumber(ARGV[1])
local refill_rate = tonumber(ARGV[2])
local now_sec     = tonumber(ARGV[3])

local data        = redis.call('HMGET', key, 'tokens', 'last_refill')
local tokens      = tonumber(data[1]) or capacity
local last_refill = tonumber(data[2]) or now_sec

local elapsed = now_sec - last_refill
tokens        = math.min(capacity, tokens + (elapsed * refill_rate))

if tokens < 1 then
    local retry_after = math.ceil((1 - tokens) / refill_rate)
    return {0, 0, retry_after}
end

tokens = tokens - 1
redis.call('HMSET', key, 'tokens', tokens, 'last_refill', now_sec)
redis.call('EXPIRE', key, math.ceil(capacity / refill_rate) * 2)
return {1, math.floor(tokens), -1}`,
};

export const USE_CASES = [
  {
    id: 'global-shield',
    title: 'Global API Edge Shield',
    tag: 'Middleware',
    badgeColor: 'emerald',
    description:
      'Protect every endpoint with a single middleware layer. Requests exceeding the global quota get HTTP 429 before your route handlers or database queries ever run.',
    codeHint: 'RateLimitMiddleware / DjangoReadyMiddleware',
    metrics: 'Key: pylimitx:global:{ip}',
  },
  {
    id: 'ai-search',
    title: 'Expensive Search & AI Inference',
    tag: 'Per-Route Decorator',
    badgeColor: 'cyan',
    description:
      'Apply tighter limits on CPU/LLM-heavy routes like /api/search or /generate/ while keeping global traffic limits loose. Independent keys guarantee the stricter limit wins.',
    codeHint: '@rate_limit(10, 60) / @django_rate_limit(20, 60)',
    metrics: 'Key: pylimitx:GET_/api/search:{ip}',
  },
  {
    id: 'burst-uploads',
    title: 'File Uploads & Burst Traffic',
    tag: 'Token Bucket',
    badgeColor: 'amber',
    description:
      'Let users upload 30 files instantly using bucket_capacity=30, then smoothly throttle sustained throughput via refill_rate=10/60 without frustrating legitimate bursts.',
    codeHint: 'algorithm="token_bucket", bucket_capacity=30',
    metrics: 'Key: pylimitx:tb:{ns}:{ip} + RedisLock',
  },
  {
    id: 'k8s-scaling',
    title: 'Multi-Worker Horizontal Scaling',
    tag: 'Redis + Lua',
    badgeColor: 'rose',
    description:
      'All counters live in Redis and execute inside single-round-trip Lua scripts (and 50ms distributed locks for token buckets), preventing race conditions across Uvicorn/Gunicorn pods.',
    codeHint: 'redis.eval(lua_script, 1, key, ...)',
    metrics: 'Atomic Redis execution',
  },
  {
    id: 'fail-open',
    title: 'Zero-Downtime Circuit Breaker',
    tag: 'Resilience',
    badgeColor: 'violet',
    description:
      'If Redis goes down, CircuitBreaker trips to OPEN after failure_threshold=3 errors, fails open to keep traffic flowing, and probes recovery automatically after 30s.',
    codeHint: 'fail_open=True, failure_threshold=3',
    metrics: 'CLOSED -> OPEN -> HALF_OPEN',
  },
  {
    id: 'custom-keys',
    title: 'Tenant, User & API Key Quotas',
    tag: 'Core RateLimiter',
    badgeColor: 'sky',
    description:
      'Call await limiter.check(namespace, identifier, ...) directly in FastAPI dependencies or Django services to enforce per-API-key, per-user, or per-tenant quotas.',
    codeHint: 'await limiter.check("api_key", key, 500, 60)',
    metrics: 'Custom namespace + identifier',
  },
];

export const RESPONSE_EXAMPLES = {
  allowedHeaders: `HTTP/1.1 200 OK
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 3`,
  blockedResponse: `HTTP/1.1 429 Too Many Requests
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 0
Retry-After: 45

{
  "detail": "Rate limit exceeded",
  "retry_after": 45
}`,
};
