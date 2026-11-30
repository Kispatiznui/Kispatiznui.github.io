# CASE-04 — XAvius · policy-governed agent orchestration

| Field | Value |
| --- | --- |
| Languages | Python 3.12 (orchestrator, guard, CLI, scripts), Rust + strict TypeScript (Tauri v2 GUI) |
| Runtime shape | 8 services in the base Compose file; per-tenant dryhack + egress-guard pairs created on demand |
| Identity | OAuth 2.1 resource server, RS256 against Keycloak 26.0 (development IdP) |
| Evidence | SQLite append-only ledger, global SHA-256 chain, checkpoints to S3 with Object Lock `COMPLIANCE` |
| Versions audited | XAvius 2.0.0 · dryhack 2.3.2 · egress-guard 2.0.0 |
| Distribution | **Local working tree only — no `.git`, no remote, no CI, no licence file** |
| Case page | `cases/xavius/index.html` (EN) · `index-es.html` (ES) |

> Authorised use only. XAvius is not a legal scanner and does not substitute an engagement
> contract; the project README carries the same warning in its first screenful.

## One paragraph

A control plane for an offensive agent. The tool engine is somebody else's — dryhack-mcp, wrapped,
pinned and shipped as the only engine the platform can call. In front of it sits a YAML policy
kernel (CIDR and domain allowlist, time window, per-`(tenant, host:port)` rate limit, tool
allowlist); next to it, inside the same network namespace as the engine, an egress guard that
starts from default deny and enforces that allowlist in iptables. Every execution and every refusal
becomes an entry in a hash-chained ledger that is periodically anchored outside the system. The
model proposes, the kernel authorises, the network imposes, the ledger proves.

## Layout (real)

```text
Xavius/
├── orchestrator/
│   ├── xavius_orchestrator/
│   │   ├── main.py             FastAPI app; /health minimal, /health/details token-gated + tenant-scoped
│   │   ├── auth.py             RS256 validation against the IdP JWKS: alg, iss, aud, exp, iat, tenant claim
│   │   ├── policy_engine.py    the kernel: allowlist · window · rate limit · tools
│   │   ├── audit.py            append-only store, UPDATE/DELETE blocked by trigger, global chain
│   │   ├── anchor.py           checkpoint sequence, prev_anchor chaining, delete-marker check
│   │   ├── broker_client.py    the only caller of the broker API
│   │   ├── instances.py        per-tenant lifecycle, labels, stack-scoped orphan cleanup
│   │   ├── egress.py · tenants.py · hosts.py · mcp_client.py · models.py · config.py
│   ├── policies/<tenant>/default.yaml     the kernel, as a diffable file
│   ├── tenants.yaml            tenant registry and its network + volume prefixes
│   ├── tests/                  8 modules · 71 collected cases
│   └── Dockerfile · pyproject.toml
├── egress-guard/               app.py (401 lines) · healthcheck.py · Dockerfile
├── dryhack/                    Dockerfile for the MCP tool engine
├── cli/xavius.py               Typer: health · scan · policy show|reload · audit tail|verify|anchor
├── gui/                        Tauri v2 (Rust) + Vite + strict TypeScript
├── deploy/keycloak/            development realm with roles, scopes and sample users
├── docker-compose.yml          orchestrator + docker-broker + Keycloak + Silo
├── docker-compose.e2e.yml      test overlay: two tenants, two CIDRs, two targets
├── scripts/                    init.sh|.ps1 · e2e.py · verify-supply-chain.ps1 · make_icon.py
├── docs/                       POLICIES.md · DEPLOYMENT.md · AUDIT-2026-11-08.md
└── data/ · backups/            ledger and work volumes, never in version control
```

## The policy kernel, as a file

```yaml
# orchestrator/policies/<tenant>/default.yaml
version: 1
name: <tenant>
allowlist:
  cidrs: [10.0.0.0/24]
  domains: []
time_window: { enabled: false, start: "00:00", end: "23:59", timezone: UTC, days: [mon, tue, wed, thu, fri, sat, sun] }
rate_limit: { enabled: true, max_calls: 30, window_seconds: 60 }
tools: { allowed: [shell, curl, python, browser], max_timeout_seconds: 300 }
```

Anything not expressed here is refused, and the refusal is a ledger entry with a reason.

## What the guard actually installs

One chain per policy load, named `XEG_<time-ns>`, built offline and swapped atomically into `OUTPUT`:

1. `RETURN` for uid 0 to the guard's own port; `REJECT` for everyone else on that port.
2. `RETURN` for loopback and for `ESTABLISHED,RELATED`.
3. `RETURN` for the Docker resolver (`127.0.0.11:53`, UDP and TCP).
4. Hard `REJECT` for cloud metadata addresses and for the orchestrator's own IP inside the subnet.
5. `RETURN` for each CIDR in the tenant allowlist.
6. Rate-limited `LOG` with prefix `xavius-egress-deny`, then terminal `REJECT`.
7. `ip6tables -P OUTPUT DROP` (loopback and established excepted) — IPv6 has no targets in v1.

## Verified numbers (all measured locally, 2026-11-08)

| Metric | Value |
| --- | --- |
| Self-audit findings | **12** — 3 high, 5 medium, 4 low (`docs/AUDIT-2026-11-08.md`) |
| Documented claims checked against the live stack | **24** — 18 held, 5 partial, **1 false** |
| E2E after remediation (Phase F, 23:55–00:15 UTC) | **23/23 PASS** |
| Orchestrator unit tests | **71/71** in 8 modules |
| Static checks | `ruff` clean · `tsc --noEmit` clean · `docker compose config` valid |
| Python in the orchestrator tree | 5,256 lines (15 modules + 8 test modules) |
| Guard / CLI / GUI / scripts | 401 · 319 · 1,104 · 614 lines |
| Tenant networks in the test overlay | `xavius-tenant-acme` 10.0.0.0/24 · `xavius-tenant-globex` 10.0.1.0/24 |
| Resource limits after fix | dryhack 2 GB/2 CPU/512 pids · guard 256 MB/0.5 CPU/128 pids · orchestrator 1 GB/2 CPU/256 pids · broker 512 MB/1 CPU/128 pids |
| Anchor cadence | startup + shutdown + every 100 entries or 3600 s; retention `COMPLIANCE` 30 days |
| Verdict for standard-security production | **Rejected** |

## Run it

```bash
./scripts/init.sh                                   # fills missing secrets into .env, backs up the old one
docker compose --profile build build                # dryhack + egress-guard images
docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d
python3 -m venv .venv && . .venv/bin/activate && pip install -e ./cli

export XAVIUS_TOKEN="<access token from the development realm>"
xavius health
xavius policy show
xavius scan --target 10.0.0.15 --tool curl --curl-args "-sS http://10.0.0.15:8080/"
xavius audit tail --limit 10
xavius audit verify
```

## Verify it

```bash
cd orchestrator
python -m pytest -q                                 # 71 cases, no Docker needed
ruff check .
python scripts/e2e.py                               # 23 assertions against a running stack

# the tamper test, on a COPY — the live ledger is never truncated
sqlite3 /tmp/audit-copy.db "DELETE FROM audit WHERE id > 150"
xavius audit verify                                 # post-fix: refused; pre-fix: reported valid=true
```

`scripts/verify-supply-chain.ps1` is the supply-chain gate. It currently fails on the reference
host because `cosign`, `syft` and `trivy` are not installed. Its default image arguments also still
say `xavius/dryhack:2.0.0` while Compose pins `2.3.2` — run it with explicit images until that is
fixed.

## Limits, stated before anyone asks

- **Inside the allowlist there is no allowlist.** The kernel decides destinations and tool names; it
  does not read the command. An authorised subnet is full access for a container that ships shell,
  curl, python and a browser by design.
- **The chain is unkeyed.** Tamper-evident against edits, gaps and truncation below the last anchor —
  not tamper-proof against someone who can write the database and recompute the hashes. The anchor is
  the only independent witness and it is unsigned, with development credentials that can write the
  bucket. Fixing this needs a key the orchestrator never holds.
- **DNS is an accepted residual channel**, because tooling has to resolve.
- **Domain allowlists are resolved at apply time**; a record that changes afterwards drifts from the
  enforced chain until a reload. CIDR-only policies avoid this.
- **Rate limits are per-process, in-memory, reset on reload** and not shared between replicas. The
  time window denies executions; it does not touch the guard.
- **No TLS.** The API is loopback HTTP and the GUI keeps bearer tokens in memory only; anything on
  the host that reaches that port sees them.
- **Single-node state**: one SQLite file, no HA, no replication, no key rotation.
- **No repository, no CI, no external review, no licence.** Everything on this page was measured by
  me on one machine (Windows 10.0.19045, Docker Desktop 29.8.2, WSL2 6.18.54.1, cgroup v2) and can
  only be demonstrated in a screen share. It has never been run against a real engagement scope.
- **Secrets hygiene**: `.env` and its `.env.bak-*` copies exist in the working tree and were never
  opened, published or committed here. The ignore rule matches `.env` literally, not the backups;
  widen it before initialising the repository.

## Related

- [`../kitty-kuromi/README.md`](../kitty-kuromi/README.md) — the same tool engine without the kernel
- [`../xammu/README.md`](../xammu/README.md) — evidence bundles, signed and chained, same problem shape
- Portfolio index: [`../../security.html`](../../security.html)
