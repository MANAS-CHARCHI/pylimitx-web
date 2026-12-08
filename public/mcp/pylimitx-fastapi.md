---
name: pylimitx-fastapi
description: Complete MCP & AI coding context for integrating pylimitx distributed Redis rate limiting in FastAPI applications.
package: pylimitx
version: "0.1.3"
framework: fastapi
python: ">=3.11"
backend: redis
repository: https://github.com/MANAS-CHARCHI/pylimitx
pypi: https://pypi.org/project/pylimitx/
---

# pylimitx — FastAPI Integration Guide (MCP Context)

Use this document as authoritative context when adding distributed Redis rate limiting to **FastAPI** applications with `pylimitx` (`0.1.3`).

## 1. Installation

```bash
# Recommended (uv)
uv add "pylimitx[fastapi]"

# Or with pip
pip install "pylimitx[fastapi]"
```

Dependencies installed:
- `pylimitx>=0.1.3`
- `redis>=7.3.0` (`redis.asyncio`)
- `fastapi>=0.135.1`

## 2. Redis Prerequisite

`pylimitx` requires a running Redis server (default `redis://localhost:6379`).

```bash
docker run -d -p 6379:6379 redis:latest
redis-cli ping  # Expected: PONG
```

## 3. Core Architecture & Public Exports

Import directly from `pylimitx`:

```python
from pylimitx import RateLimiter, RateLimitMiddleware, rate_limit, RateLimitExceeded
```

- `RateLimiter`: Core async Redis-backed limiter using atomic Lua scripts (`sliding_window.lua`, `token_bucket.lua`), `RedisLock` (50ms TTL), and `CircuitBreaker` (fail-open safety).
- `RateLimitMiddleware`: Starlette `BaseHTTPMiddleware` enforcing global rate limits under namespace `"global"`.
- `@rate_limit(...)`: Per-route async decorator enforcing limits under namespace `"{METHOD}_{path}"` (e.g., `"GET_/api/search"`).
- `RateLimitExceeded`: Exception raised by `RateLimiter.check()` carrying `.limit`, `.remaining`, and `.retry_after`.

## 4. Critical FastAPI Integration Rules

1. **Register `RateLimitMiddleware` BEFORE defining routes** so requests are intercepted before route handler execution.
2. **Attach `app.state.pylimitx_limiter`** if using `@rate_limit(...)` decorators:
   ```python
   redis = Redis.from_url("redis://localhost:6379", decode_responses=True)
   app.state.pylimitx_limiter = RateLimiter(redis=redis)
   ```
   If `app.state.pylimitx_limiter` is missing, `@rate_limit` passes requests through without limiting.
3. **Include `request: Request` in decorated route signatures**:
   `@rate_limit` inspects positional and keyword arguments for a `fastapi.Request` instance. Every decorated endpoint MUST accept `request: Request`.
4. **Priority Rule (Middleware + Decorator together)**:
   Middleware uses Redis key `pylimitx:global:{identifier}` (or `pylimitx:tb:global:{identifier}`).
   Decorator uses `pylimitx:{METHOD}_{path}:{identifier}` (or `pylimitx:tb:{METHOD}_{path}:{identifier}`).
   Because keys are independent, **the stricter limit always wins**, and exhausting one decorated endpoint does not exhaust other endpoints.
   Note: `RateLimitMiddleware` preserves `429` responses returned by `@rate_limit` without overwriting their headers.

## 5. Complete FastAPI Example

```python
from fastapi import FastAPI, Request, UploadFile
from redis.asyncio import Redis
from pylimitx import RateLimiter, RateLimitMiddleware, rate_limit

app = FastAPI(title="FastAPI + pylimitx")

# 1. Initialize async Redis & attach RateLimiter to app.state (for @rate_limit)
redis = Redis.from_url("redis://localhost:6379", decode_responses=True)
app.state.pylimitx_limiter = RateLimiter(
    redis=redis,
    fail_open=True,
    failure_threshold=3,
    recovery_timeout=30,
)

# 2. Add global middleware BEFORE route definitions
app.add_middleware(
    RateLimitMiddleware,
    redis_url="redis://localhost:6379",
    limit=100,
    window=60,
    algorithm="sliding_window",
    fail_open=True,
    failure_threshold=3,
    recovery_timeout=30,
)

# 3. Routes protected by global middleware + optional stricter per-route decorators
@app.get("/api/search")
@rate_limit(limit=10, window=60, algorithm="sliding_window")
async def search(request: Request, q: str = ""):
    return {"query": q, "results": []}

@app.post("/api/upload")
@rate_limit(
    limit=10,
    window=60,
    algorithm="token_bucket",
    bucket_capacity=30,      # Burst up to 30 requests immediately
    refill_rate=10 / 60,     # Refill at 10 tokens per 60 seconds
)
async def upload(request: Request, file: UploadFile):
    return {"filename": file.filename, "uploaded": True}

@app.get("/api/health")
async def health():
    # Protected by global middleware (100 req / 60s)
    return {"status": "ok"}
```

## 6. Direct `RateLimiter` Usage (Custom Keys / User IDs / API Keys)

When rate limiting by authenticated `user_id` or `api_key` instead of IP:

```python
from fastapi import Depends, HTTPException, Header
from pylimitx import RateLimiter, RateLimitExceeded

async def enforce_api_key_limit(x_api_key: str = Header(...)):
    try:
        result = await app.state.pylimitx_limiter.check(
            namespace="api_key",
            identifier=x_api_key,
            limit=500,
            window=60,
            algorithm="token_bucket",
            bucket_capacity=100,
            refill_rate=500 / 60,
        )
        return result
    except RateLimitExceeded as exc:
        raise HTTPException(
            status_code=429,
            detail={"detail": "Rate limit exceeded", "retry_after": exc.retry_after},
            headers={
                "X-RateLimit-Limit": str(exc.limit),
                "X-RateLimit-Remaining": "0",
                "Retry-After": str(exc.retry_after),
            },
        )
```

## 7. Algorithms Reference

### Sliding Window (`algorithm="sliding_window"`, default)
- Redis structure: Sorted Set (`ZREMRANGEBYSCORE`, `ZCARD`, `ZADD`, `EXPIRE`, `PTTL`).
- Key: `pylimitx:{namespace}:{identifier}`.
- Tracks exact millisecond timestamps with UUID request IDs — prevents boundary bursts.

### Token Bucket (`algorithm="token_bucket"`)
- Redis structure: Hash (`HMGET`, `HMSET`, `EXPIRE`) protected by `RedisLock` (`pylimitx:lock:{namespace}:{identifier}`, 50ms TTL).
- Key: `pylimitx:tb:{namespace}:{identifier}`.
- Parameters:
  - `bucket_capacity`: Max burst size. Defaults to `limit` if omitted.
  - `refill_rate`: Tokens per second. Defaults to `limit / window` if omitted.

## 8. Circuit Breaker & Fail-Open Safety

- States: `closed` -> `open` (after `failure_threshold`, default `3`) -> `half_open` (after `recovery_timeout`, default `30`s).
- Logs warnings: `pylimitx.redis_failure` and `pylimitx.circuit_transition`.
- When `fail_open=True` (default), requests are allowed through (`remaining=-1`, rate-limit headers omitted) so Redis outages never take down your API.
- When `fail_open=False`, Redis failures raise `RateLimitExceeded(limit=0, remaining=0, retry_after=60)`.

## 9. Identifier & Response Headers

- **Client Identifier**: First IP in `X-Forwarded-For` header, falling back to `request.client.host`.
- **Allowed Response Headers**:
  - `X-RateLimit-Limit`: `<limit>`
  - `X-RateLimit-Remaining`: `<remaining>`
- **Blocked Response (`429 Too Many Requests`)**:
  - Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining: 0`, `Retry-After: <seconds>`
  - JSON Body: `{"detail": "Rate limit exceeded", "retry_after": <seconds>}`
