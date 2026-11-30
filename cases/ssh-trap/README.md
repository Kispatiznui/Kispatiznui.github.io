# CASE-05 — SSH-Trap · honeypot telemetry pipeline

| Field | Value |
| --- | --- |
| Language | Python ≥3.10 (recorded run: 3.14 / Windows) |
| Runtime deps | `requests`, `rich`, `python-dotenv` — nothing else |
| Sensor | Cowrie (`cowrie/cowrie:latest`) under Docker Compose, port `2222:22` |
| Store | SQLite in WAL mode, 5 tables, additive migrations via `PRAGMA user_version` |
| Size | 2,992 lines in `sshtrap/` (9 files) · 1,125 lines of tests (5 files + conftest) |
| Quality (recorded 2026-10-26) | 70 passed · 71% coverage · ruff clean · `mypy --strict` clean |
| Licence | **MIT** — `LICENSE` present |
| Distribution | Local working tree only: no `.git`, no remote, no CI |
| Case page | `cases/ssh-trap/index.html` (EN) · `index-es.html` (ES) |

> Read `SECURITY.md` before pointing this at any network. A honeypot is an intentionally vulnerable
> service; this pipeline was built and tested on a lab segment and has never captured live traffic.

## One paragraph

Cowrie writes JSON events; everything after that is mine. A tailing parser tracks a byte offset,
normalises ten Cowrie event names and drops two noise types, and skips a line that is not JSON
instead of dying on it. Events go through a bounded queue (5,000) to two worker threads that enrich
source addresses against three providers under per-provider minimum intervals, a 429 penalty box and
TTL caches with single-flight de-duplication. Results land in a WAL database with raw events,
per-IP profiles, aggregates and harvested credentials, and a Rich `Live` dashboard renders it at 4
frames per second. Retention is 90 days by default — implemented, tested, and never scheduled.

## Layout (real)

```text
SSH-Trap/
├── sshtrap/
│   ├── log_parser.py       411 · tail -f equivalent, rotation-aware, normalising
│   ├── pipeline.py         267 · bounded queue, 2 workers, batched flush (25 / 0.25 s)
│   ├── threat_intel.py     477 · 3 providers, RateLimiter, TTL cache, single-flight
│   ├── database.py         655 · schema, WAL pragmas, aggregates, retention prune
│   ├── dashboard.py        409 · Rich Live, alternate screen, threat bands
│   ├── cli.py              496 · run · backfill · stats · top · show-ip · export · check · reset
│   ├── config.py           256 · frozen dataclasses, env coercion, log discovery
│   └── __main__.py · __init__.py
├── tests/                  test_log_parser · test_pipeline · test_database
│                           test_threat_intel · test_dashboard · conftest
│   └── fixtures/cowrie_sample.json   28 lines, one deliberately not JSON
├── main.py                 20-line shim used by the Makefile
├── docker-compose.yml      cowrie · 2222:22 · honeynet bridge · 1.0 cpu / 768M · no-new-privileges
├── Makefile                venv install lint typecheck test coverage up down logs check dashboard backfill stats export clean
├── pyproject.toml          ruff (E F W I UP B C4 SIM RUF) · mypy strict · pytest --strict-markers
├── README.md · ARCHITECTURE.md · SECURITY.md · LICENSE · .env.example
└── data/ · logs/ · out/    runtime artefacts
```

## Design decisions worth arguing about

| Decision | Reason |
| --- | --- |
| Bounded queue, not unbounded | Enrichment is slow because of somebody else's rate limit; an unbounded queue turns an outage into an OOM kill with the offset already past un-stored events |
| Threads over asyncio | The provider caps (45 and ~24 req/min) set the ceiling; two workers plus one `RLock` around one connection is auditable in one sitting |
| SQLite WAL | One batched writer, a reader polling aggregates 4×/s; WAL lets both proceed without blocking, which is the exact trade this tool needs |
| Cached profiles + single-flight | A botnet repeats; 27 events from 4 addresses must cost 4 provider calls, not 27 |
| `sqrt(reports)` in the score | Report volume is heavily skewed (500–5,000 for botnets, 1–5 for one-off scanners); linear weighting saturates the top and destroys ordering |
| Retention in the store | Source IPs are personal data; the window is a constructor argument, not a deployment note |

## Verified numbers

| Metric | Value |
| --- | --- |
| Package / tests | 2,992 / 1,125 lines |
| Test result (recorded) | **70 passed** |
| Coverage (recorded) | **71%** — dashboard 97 · database 94 · log_parser 88 · threat_intel 84 · pipeline 80 · config 76 |
| `mypy sshtrap tests --strict` | no issues in 15 source files |
| `ruff check .` | clean, with three documented ignores (E501, RUF001, RUF002) |
| Events accepted / dropped | 10 / 2 Cowrie event types |
| Fixture | 28 lines, 27 parse, 4 source addresses, 9 event types, 4.5-minute window |
| Queue / workers / batch | 5,000 / 2 / 25 events or 0.25 s linger |
| Throttles | ip-api 1.5 s · AbuseIPDB 1.3 s · VirusTotal ≥2.0 s · timeout 8 s · 3 retries · backoff 1.7 |
| Caches | geolocation 24 h · threat intel 6 h · single-flight per address |
| Retention | `retention_days=90` default, `prune()` keeps aggregates |
| Live captures to date | **0** — synthetic fixture only |

## Run it

```bash
make venv install
cp .env.example .env            # 17 keys; the two provider keys are optional
make up                         # docker compose up -d  → cowrie on host port 2222
make check                      # validates config, log path and keys (+ one live probe)
make dashboard                  # python main.py run
```

Before `make up`, read the port mapping: it publishes on every interface, not on loopback. On a
machine with a routable address, the sensor is reachable as soon as the container starts.

## Verify it (offline, no key, no network)

```bash
make test                       # 70 cases against a fake HTTP session
make coverage                   # per-module coverage report
make lint && make typecheck     # ruff + mypy --strict

python main.py backfill --log-file tests/fixtures/cowrie_sample.json
python main.py stats
python main.py top attackers --limit 5
python main.py export --format csv --output out/events.csv

# back-pressure, on purpose: the tail must stop rather than drop
python main.py run --no-enrich --from-start --workers 1 --queue-size 10
```

## Limits, stated before anyone asks

- **Never deployed.** No real traffic has passed through it, so there are no base rates, no
  false-positive measurements and no evidence the threat bands behave outside a fixture.
- **Retention has no scheduler.** `prune()` is implemented and unit-tested; no CLI verb, no timer and
  no periodic call in the pipeline runs it.
- **Privacy posture is incomplete.** Addresses leave the host to three providers, one of them
  (`http://ip-api.com/json/`) over plain HTTP. No processing agreement, no lawful-basis note, no
  redaction on the export path.
- **`out/` is not ignored.** `.gitignore` covers `data/` and `logs/*.json` but not the export
  directory, so a CSV of telemetry is one `git add .` away.
- **Isolation lives in a checklist.** Compose sets CPU, memory and `no-new-privileges`; the network
  segregation that actually protects the host is documented in `SECURITY.md` for a human to apply.
- **Floating base image.** `cowrie/cowrie:latest` means the recorded run and today's run may not be
  the same software.
- **The CLI layer is the weakest tested part** — covered by smoke paths rather than unit tests, which
  is why 71% overstates confidence in what an operator touches.
- **Not published.** No `.git`, no CI, no external review — although the README documents a clone URL
  and a contributing workflow as if there were.

## Related

- [`../client-surface-audits/README.md`](../client-surface-audits/README.md) — the defensive-deliverable side of the same question
- [`../xavius/README.md`](../xavius/README.md) — the offensive counterpart, with an enforcement layer this one does not have
- Portfolio index: [`../../security.html`](../../security.html)
