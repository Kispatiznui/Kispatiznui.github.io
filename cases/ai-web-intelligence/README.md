# CASE-03 — AI Web Intelligence · passive posture platform (partial)

| Field | Value |
| --- | --- |
| Repository | Local git tree; remote `github.com/Kispatiznui/ai-web-intelligence` is configured but **not published** |
| Stack | Python 3.12 backend, Node 20 frontend, pnpm and npm, Electron desktop shell |
| Last recorded commit | 2026-10-22 — "9/10 adapters y pipeline de escaneo (sin ZAP binario)" |
| Status | **Partial: scaffold, versioned contracts, SSRF guard with tests, health endpoint.** HTTP engine, fingerprinting, AI-builder detection and dashboard are pending |
| Case page | `cases/ai-web-intelligence/index.html` (EN) · `index-es.html` (ES) |

## One paragraph

A platform intended to discover sites, fingerprint their technology, collect evidence of AI-based
website builders, and **passively** audit the security posture of what it finds — passively meaning
no intrusive scanning. The reason it is on this page is the build order: the outbound-request
boundary (an SSRF guard, standard library only, with its own test file) was written before the
transport that would use it, and the transport does not exist yet.

## Layout (real)

```text
ai-web-intelligence/
├── backend/
│   ├── app/api/v1/         router · engines_router · network_router
│   ├── app/core/           config · trusted_core
│   ├── app/adapters/
│   │   ├── frameworks/     subfinder httpx dnsx naabu nuclei katana
│   │   │                   ffuf whatweb playwright owasp_zap   # 10 adapters
│   │   ├── http/           client · ssrf.py                    # the guard
│   │   └── sources/        framework_contracts
│   ├── app/engines/
│   │   ├── active/         6 engine definitions
│   │   ├── ai_site_detector/  models · sources · exporters
│   │   └── detectors/      project_attribution
│   └── tests/
│       ├── unit/           6 files
│       ├── integration/    test_api
│       └── security/       test_ssrf.py
├── contracts/openapi/openapi.json · contracts/examples/
├── frontend/               Node 20, Vitest, src/test, src/services/api.test.ts
├── e2e/                    api.e2e.ts · complete_flow.e2e.ts · playwright.config.ts
├── desktop/                Electron: main.js · preload.js · build.js
├── zap/                    vendored ZAP distribution (binary not shipped)
├── docs/architecture/ docs/operations/ docs/security/
└── SECURITY.md · README.md · .env.example
```

## What the guard does

`backend/app/adapters/http/ssrf.py` — no third-party dependencies:

| Rule | Value |
| --- | --- |
| Schemes | `http`, `https` only |
| Ports | `80`, `443`, `8080`, `8443` |
| Blocked ranges | private and loopback space plus `100.64.0.0/10` (CGNAT), `169.254.0.0/16` (link-local / cloud metadata), `192.0.0.0/24`, `198.18.0.0/15`, `240.0.0.0/4`, `fd00:ec2::/32` (AWS IPv6 metadata), `64:ff9b::/96` (NAT64) |
| Blocked hostnames | `localhost`, `metadata.google.internal`, `metadata`, `instance-data` |
| Blocked suffixes | `.localhost`, `.local`, `.internal`, `.lan`, `.home.arpa` |
| Resolution | every answer checked, not the first; mixed public/private is blocked; DNS failure is blocked |
| Contract with the transport | returns a frozen `ValidatedTarget` with the address to **pin**; every redirect must be revalidated (DNS rebinding) |

`backend/tests/security/test_ssrf.py` covers eight behaviours and needs nothing but pytest:
blocked literal IPs, public IP allowed, bad schemes and ports, internal hostnames and literals, a
domain resolving private, mixed resolution, public domain allowed, DNS failure blocked.

## Verify

```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -e ".[dev]"

pytest
pytest tests/security/test_ssrf.py -v                  # the guard, offline
uvicorn app.main:app --reload                          # health endpoint + mounted routers

cd ../frontend
pnpm install && pnpm dev
pnpm test                                              # Vitest

npx playwright test --config e2e/playwright.config.ts   # needs the backend running
```

The check I would run in an interview: delete one CIDR from the denylist and rerun
`tests/security/test_ssrf.py`. A guard that fails a test when weakened is a guard.

## Honest inventory

| Component | State |
| --- | --- |
| SSRF guard + tests | Built |
| OpenAPI contracts, versioned in-repo | Built |
| Health endpoint | Built |
| Framework adapters | 9 of 10 (ZAP binary not shipped) |
| Engine definitions (6) | Shaped, not implemented |
| HTTP engine | **Not built** |
| Fingerprinting | **Not built** |
| AI-builder detection | **Not built** — no labelled sample set, therefore no accuracy figure |
| Dashboard | **Not built** |
| Repo hygiene | Both pnpm and npm lockfiles committed; ZAP vendored; scratch artefacts in the working tree |

## Known limits

- The guard currently protects nothing: no code path calls `validate_url` on a live request.
- Adapters shell out to tools that resolve names and follow redirects; Python-side validation does
  not constrain them. That boundary is designed, not built.
- "Passive" needs a per-host request budget and an allow-listed path set before it is a technical
  claim rather than an intent.
- Builder attribution is an inference; the output schema must keep observation and conclusion apart.
- Collected evidence about live sites and their owners is third-party personal data; there is no
  documented retention rule yet.

## Related

- [`../xammu/README.md`](../xammu/README.md) — the same discipline applied to a measurement that is finished
- [`../client-surface-audits/README.md`](../client-surface-audits/README.md) — the manual version of a passive posture review
- Portfolio index: [`../../security.html`](../../security.html)
