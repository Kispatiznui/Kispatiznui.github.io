# CASE-01 — XAMMU · WAF behaviour profiler

| Field | Value |
| --- | --- |
| Repository | <https://github.com/founderkispat/Xammu> (public) |
| Language / runtime | Go, module `xammu`, `go 1.22` in `go.mod` |
| Licence | Apache-2.0 |
| Version | 1.0.0 |
| Status | **Functional and in review — not an approved product** |
| Case page | `cases/xammu/index.html` (EN) · `cases/xammu/index-es.html` (ES) |

## One paragraph

XAMMU answers "how does this perimeter actually treat requests?" by sending inert,
marker-shaped probes through **one authorised egress channel**, once per target, and
publishing the result as an append-only bundle with a SHA-256 hash chain and an
Ed25519-signed manifest. It is a measurement tool with the scope gate in the code.

## What it is / what it is not

**Is**

- a one-pass behavioural profiler of a perimeter, driven by an inert corpus and a signed
  C-09 authorisation;
- an evidence producer: report + annexes (ES/EN) + SARIF over sealed journals;
- a fail-closed sender: the single HTTP client validates destination, method, scheme,
  path, budget and expiry before the socket opens.

**Is not** (these negations are binding, they are implemented as code paths)

- not a vulnerability scanner, and no report may be presented as a security assessment
  of a WAF or of the application behind it;
- not an exploitation tool and not a bypass toolkit — the corpus inertness gate runs at
  load and there is no flag that skips it;
- not a scope-widener: plan flags narrow the authorisation, never extend it;
- no numeric confidence scale anywhere: attribution strength is an ordinal enum;
- no SIEM, database, frontend or multi-user support in v1 — single-user CLI, one target
  per execution.

## Repository layout (real)

```text
Xammu/
├── cmd/xammu/          CLI: run, report, verify, gate, corpus, lab, key,
│                       authorization, plan, load, bundle, read
├── internal/           21 packages
│   ├── httpclient/     the only code that opens a socket
│   ├── gate/           scope + inertness + budget admission
│   ├── corpus/         loader, inertness door, encodings
│   ├── effectiveness/  arms, metrics, E-01/E-02/E-03 journals
│   ├── attributor/ hypothesis/ classifier/ fingerprint/
│   ├── integrity/ tamper/ orchestrator/ report/ contracts/ annex/
│   └── discover/ inference/ labcheck/ labctl/ observer/ runlock/ yamlish/
├── schemas/            xammu-gate-v1, xammu-policy-v1, xammu-publication-v1
├── policies/           effectiveness-reference.yaml, profiling-demo.yaml
├── authorizations/     signed C-09 documents + .sig sidecars
├── trust/              public keys, issuer keyring, registry.md
├── publications/       waf-effectiveness-2026-11-05-r6, -r7
├── runs/               sealed bundles: demo-lab, demo-origin, r3…r7
├── corpus/             calibration, development, effectiveness, independent_validation
├── lab/                reference fixture: origin, waf, compose.yaml, verify.sh, DIGESTS.txt
├── examples/           ci, reference-waf
├── docs/               acceptance.md, key-custody.md, waf-signatures.md, audit-handoff.md
└── scripts/            certify.sh, ci-local.sh, fuzz.sh, release.sh
```

## Size and tests

| Metric | Value |
| --- | --- |
| `.go` files | 187 |
| `_test.go` files | 65 |
| `Test*` functions | 475 (plus 4 `Fuzz*`) |
| Packages | 21 under `internal/`, 25 Go packages total |

## The published run, and its honest label

Run `waf-effectiveness-2026-11-05-r7`, sealed in `publications/waf-effectiveness-2026-11-05-r7/`.

| Field | Value |
| --- | --- |
| Verdict | PASS · exit 0 · no failed checks · 6/6 applicable checks |
| Cases | 600 (300 attack / 300 benign), arms: baseline + tamper |
| Confusion matrix (baseline) | TP 300 · FN 0 · FP 0 · TN 300 · excluded 0 |
| Rates | TPR 100% · FPR 0% · Precision 100% · F1 100% · MCC 100% |
| Tamper arm | TP 285 · FN 15 · FP 0 · TN 299 · excluded 1 · TPR 95.00% (Δ −5.00 pp, informational) |
| Latency | p50 0.00 · p95 0.00 · p99 1.00 ms (n=600, nearest rank) |
| Manifest | `sha256:07e6ccab529c0992a9a3bed87bed62348bd85b1858fca90cec41a46a6fee9497` |
| Signer | key id `edabfbcda5eb8f56` · signature valid · signer anchored |
| Policy | `sha256:8fdd3a47858e0d9b8f12d63f6ae09c2baf090578cd0be44eced054f847a82ea9` |
| Corpus digest | `sha256:377882d1ccaea712fdee69f8ec96a46c7976a565658c32a3e8c4082dd06eeefd` |
| Authorisation | `AUTH-EFFECTIVENESS-LOCAL-002` |
| Signed artifacts | `effectiveness_cases.jsonl`, `effectiveness_metrics.jsonl`, `effectiveness_outcomes.jsonl` (each with its own sha256) |

> **Target = the repository's own reference WAF fixture.** These figures demonstrate that the
> pipeline measures correctly. They are not the efficacy of any real product, and this file
> should never be quoted as a benchmark.

## Reproduce

Offline against the sealed bundle (no traffic, no Docker):

```bash
cd Xammu
go run ./cmd/xammu verify --publication publications/waf-effectiveness-2026-11-05-r7 \
  --trust-key trust/waf-effectiveness.pub

bash scripts/certify.sh    # format, vet, full suite, govulncheck, corpus + effectiveness
                           # checks, verify of every sealed bundle, reproducible build
bash scripts/ci-local.sh   # local mirror of .github/workflows/ci.yml; SKIPs are counted

go run ./cmd/xammu report --run demo-lab \
  --authorization AUTH-SMOKE-LOCAL-001 --authorizations authorizations \
  --issuer-keyring trust/issuers --corpus corpus \
  --cell 'sqli|query|canonical|/api/search'
```

Live pass (illustrative — the bundled demo authorisations expired on 2026-10-29, so a new
`run` is refused by design; the sealed bundles still re-derive):

```bash
cd lab && bash build.sh && bash verify.sh   # needs a Docker daemon

go run ./cmd/xammu run \
  --authorization authorizations/smoke-local.json --authorize AUTH-SMOKE-LOCAL-001 \
  --issuer-keyring trust/issuers \
  --corpus corpus --runs-dir runs --run my-first-pass --budget 48 \
  --path /api/search --class sqli --vector query,body_json,cookie \
  --signing-key "$TEMP/xammu-demo-lab.ed25519"
```

Gate exit codes: `0` every applicable check passes · `1` a check failed (a result about the
target) · `2` the gate could not evaluate (a defect in the tool).

## Open acceptance criteria

Two of the 29 handoff criteria cannot be closed by this repository alone and are declared, not
claimed:

1. a green CI run (the lab job needs a Docker runner; the 134-check `lab/verify.sh` result
   belongs to a recorded run on another machine);
2. an external engineer reading a report cold and explaining the findings without help.

See `docs/acceptance.md` in the repository for the per-criterion evidence table.

## Related

- [`../kitty-kuromi/README.md`](../kitty-kuromi/README.md) — where a profiling result goes next
- [`../client-surface-audits/README.md`](../client-surface-audits/README.md) — the annex format this tool feeds
- Portfolio index: [`../../security.html`](../../security.html)
