---
name: pylimitx-django
description: Complete MCP & AI coding context for integrating pylimitx distributed Redis rate limiting in Django & DRF applications.
package: pylimitx
version: "0.1.3"
framework: django
python: ">=3.11"
backend: redis
repository: https://github.com/MANAS-CHARCHI/pylimitx
pypi: https://pypi.org/project/pylimitx/
---

# pylimitx — Django Integration Guide (MCP Context)

Use this document as authoritative context when adding distributed Redis rate limiting to **Django** and **Django REST Framework** applications with `pylimitx` (`0.1.3`).

## 1. Installation

```bash
# Recommended (uv)
uv add "pylimitx[django]"

# Or with pip
pip install "pylimitx[django]"
```

Dependencies installed:
- `pylimitx>=0.1.3`
- `redis>=7.3.0` (`redis.asyncio`)
- `django>=5.2.12`
- `djangorestframework>=3.16.1`

## 2. Redis Prerequisite

`pylimitx` requires a running Redis server (default `redis://localhost:6379`).

```bash
docker run -d -p 6379:6379 redis:latest
redis-cli ping  # Expected: PONG
```

## 3. Core Exports for Django

```python
from pylimitx import (
    RateLimiter,
    RateLimitExceeded,
    django_rate_limit,
    DjangoRateLimitMiddleware,
    DjangoReadyMiddleware,
)
```

- `DjangoRateLimitMiddleware` (`pylimitx.integrations.django.middleware.DjangoRateLimitMiddleware`): Sync & async-capable Django middleware. Reads `REDIS_URL`, `LIMIT`, and `WINDOW` from `settings.RATE_LIMIT_CONFIG` (with defaults `redis://localhost:6379`, `100`, `60`).
- `DjangoReadyMiddleware` (`pylimitx.integrations.django.ready_middleware.RateLimitMiddleware`): Subclass of `DjangoRateLimitMiddleware` that automatically forwards ALL 9 `RATE_LIMIT_CONFIG` options (`REDIS_URL`, `LIMIT`, `WINDOW`, `ALGORITHM`, `BUCKET_CAPACITY`, `REFILL_RATE`, `FAIL_OPEN`, `FAILURE_THRESHOLD`, `RECOVERY_TIMEOUT`) from `settings.py`.
- `@django_rate_limit(...)`: Decorator supporting both **sync** and **async** function-based views as well as Class-Based View methods.

## 4. Critical Django Integration Rules

1. **Place middleware EARLY in `MIDDLEWARE`** in `settings.py` (right after `SecurityMiddleware`) so rate-limited requests return `429` before sessions, CSRF, or view logic execute.
2. **Use `ready_middleware.RateLimitMiddleware` when configuring `ALGORITHM` or circuit-breaker keys in `RATE_LIMIT_CONFIG`**:
   `DjangoReadyMiddleware` reads every key in `RATE_LIMIT_CONFIG`, including `ALGORITHM`, `BUCKET_CAPACITY`, `REFILL_RATE`, `FAIL_OPEN`, `FAILURE_THRESHOLD`, and `RECOVERY_TIMEOUT`.
3. **Decorator Limiter Injection (`request.pylimitx_limiter`)**:
   `@django_rate_limit` looks up `getattr(request, "pylimitx_limiter", None)`.
   - If you use `@django_rate_limit` on views, attach a `RateLimiter` instance to `request.pylimitx_limiter` in a lightweight middleware (or custom request hook).
   - If `request.pylimitx_limiter` is not set, `@django_rate_limit` safely passes the request through without blocking.
4. **Sync + Async Support**:
   Both `DjangoRateLimitMiddleware` and `@django_rate_limit` automatically detect coroutines (`inspect.iscoroutinefunction`) and work under both WSGI (sync) and ASGI (async) Django deployments.

## 5. Complete Django Example

### `settings.py`

```python
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    # Place rate limiting early in MIDDLEWARE
    "pylimitx.integrations.django.ready_middleware.RateLimitMiddleware",
    # Optional custom middleware to attach request.pylimitx_limiter for @django_rate_limit:
    # "myapp.middleware.AttachPyLimitXMiddleware",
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
    # "BUCKET_CAPACITY": 200,       # token_bucket only
    # "REFILL_RATE": 100 / 60,      # token_bucket only (tokens/sec)
    "FAIL_OPEN": True,
    "FAILURE_THRESHOLD": 3,
    "RECOVERY_TIMEOUT": 30,
}
```

### Optional `myapp/middleware.py` (to power `@django_rate_limit` per-view overrides)

```python
from django.conf import settings
from redis.asyncio import Redis
from pylimitx import RateLimiter

_config = getattr(settings, "RATE_LIMIT_CONFIG", {})
_redis = Redis.from_url(_config.get("REDIS_URL", "redis://localhost:6379"), decode_responses=True)
_limiter = RateLimiter(
    redis=_redis,
    fail_open=_config.get("FAIL_OPEN", True),
    failure_threshold=_config.get("FAILURE_THRESHOLD", 3),
    recovery_timeout=_config.get("RECOVERY_TIMEOUT", 30),
)

class AttachPyLimitXMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.pylimitx_limiter = _limiter
        return self.get_response(request)
```

### `views.py` (Sync FBV, Async FBV, and Class-Based Views)

```python
from django.http import HttpResponse, JsonResponse
from django.views import View
from pylimitx import django_rate_limit

# Sync Function-Based View (20 req / 60s)
@django_rate_limit(limit=20, window=60)
def search_view(request):
    return JsonResponse({"results": []})

# Async Function-Based View with Token Bucket burst
@django_rate_limit(
    limit=10,
    window=60,
    algorithm="token_bucket",
    bucket_capacity=25,
    refill_rate=10 / 60,
)
async def ai_generate_view(request):
    return JsonResponse({"status": "generated"})

# Class-Based View (5 req / hour)
class ExportView(View):
    @django_rate_limit(limit=5, window=3600)
    def post(self, request):
        return HttpResponse("Exporting...")
```

### `urls.py`

```python
from django.urls import path
from . import views

urlpatterns = [
    path("search/", views.search_view),
    path("generate/", views.ai_generate_view),
    path("export/", views.ExportView.as_view()),
]
```

## 6. Algorithms & Keys

- **Sliding Window (`sliding_window`)**: Redis Sorted Set (`pylimitx:{namespace}:{identifier}`), exact ms timestamps, prevents boundary spikes.
- **Token Bucket (`token_bucket`)**: Redis Hash (`pylimitx:tb:{namespace}:{identifier}`) + distributed `RedisLock` (`pylimitx:lock:{namespace}:{identifier}`, 50ms TTL). Supports burst up to `BUCKET_CAPACITY` (defaults to `LIMIT`) and steady refill `REFILL_RATE` (defaults to `LIMIT / WINDOW`).
- **Namespaces**:
  - Middleware uses `"global"` -> `pylimitx:global:{ip}`
  - `@django_rate_limit` uses `"{METHOD}_{request.path}"` -> e.g. `pylimitx:GET_/search/:{ip}`

## 7. Identifier & Response Headers

- **Client Identifier**: First IP from `request.META.get("HTTP_X_FORWARDED_FOR")`, falling back to `request.META.get("REMOTE_ADDR", "unknown")`.
- **Allowed Response Headers**:
  - `X-RateLimit-Limit`: `<limit>`
  - `X-RateLimit-Remaining`: `<remaining>`
- **Blocked Response (`429 Too Many Requests` JsonResponse)**:
  - Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining: 0`, `Retry-After: <seconds>`
  - Body: `{"detail": "Rate limit exceeded", "retry_after": <seconds>}`

## 8. Circuit Breaker & Fail-Open Behavior

- After `FAILURE_THRESHOLD` (default `3`) consecutive Redis errors, the circuit transitions `closed -> open`.
- While `open`, traffic passes through when `FAIL_OPEN=True` (`remaining=-1`, headers omitted) until `RECOVERY_TIMEOUT` (default `30`s) elapses, then probes in `half_open`.
- Set `FAIL_OPEN=False` for strict fail-closed enforcement (returns `429` with `retry_after=60`).
