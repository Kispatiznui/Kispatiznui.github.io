# CASE-02 — KITTY & KUROMI · containerised engagement kit

| Field | Value |
| --- | --- |
| Language / runtime | Python 3, Docker Compose v2 |
| Images | `kitty:latest` (~770 MB) and `kuromi:latest` (~5.7 GB, built `FROM kitty:latest`) |
| Modules | 6 in KITTY, 7 in KUROMI |
| Distribution | **Local working tree only — no public repository** |
| Safety docs | `SECURITY.md` (written authorisation required before use) |
| Case page | `cases/kitty-kuromi/index.html` (EN) · `index-es.html` (ES) |

## One paragraph

Two products that travel as one. KITTY is a modular launcher for reconnaissance and edge evasion;
KUROMI is the post-exploration half layered on the same base. Both run from USB, install nothing on
the host, live in a `--rm` container, and write every command they build into a session log that
becomes the reproduction section of the deliverable.

## Layout (real)

```text
kitty/
├── kitty.py · kuromi.py          entry shims (each image's ENTRYPOINT)
├── run_kitty.sh|.bat             USB launchers (same for kuromi)
├── kitty/
│   ├── cli.py · ui.py · config.py
│   ├── core/  scope · runner · http · state · errors · context
│   └── modules/  recon · web_analyzer · waf_profiler ·
│                 firewall_evasion · custom_scripts · report_generator
├── kuromi/
│   ├── cli.py · ui.py · config.py
│   ├── core/  kit · gate · handlers · secrets · vault · tools
│   └── modules/  payload_generator · evasion_module · lateral_movement ·
│                 persistence · post_exploit · c2_handler · report_generator
├── Dockerfile · Dockerfile.kuromi · docker-compose.yml
├── tests/            16 files, no network, no targets
├── scripts/ payloads/ reports/       mounted volumes
├── requirements.txt · requirements-dev.txt
└── SECURITY.md · README.md
```

## Design constraints that actually shaped the code

| Constraint | How it shows up |
| --- | --- |
| No host installation | Launchers only check Docker and call `docker compose run --rm`; every external binary runs inside the image |
| Ephemeral by construction | `--rm` on every run; only `reports/`, `scripts/`, `tmp/`, `payloads/` and one named volume persist; no fixed `container_name` |
| Every command logged | `core/runner.py` executes argv-only subprocesses (never a shell string), captures the command, status and output, and the report prints those exact strings |
| Two typed gates | No traffic before `I HAVE AUTHORIZATION`; each mutating verb additionally requires `I ACCEPT THE IMPACT`, remembered per `host::verbo` |
| Redaction by default | One function is the only writer of secrets; passwords, `user:pass@host` and NTLM/Kerberos pairs are masked at the logging entry point and the finished report is rescanned and declares 0 matches |
| Product handoff | Exit code **75**: the host launcher starts the sibling image against the same volume with `--no-build` |
| Least privilege | `cap_add: NET_RAW, NET_ADMIN, NET_BIND_SERVICE` instead of `--privileged`, plus `no-new-privileges:true`; a `kitty-l2` profile exists for when NAT distorts a result |
| Supply chain | ProjectDiscovery binaries are checked against the release's published `checksums.txt` (sha256) before install; the optional build token never reaches the build log |

## Verified numbers

| Metric | Value |
| --- | --- |
| Test baseline (2026-10-27) | **313 passed** inside `kuromi:latest` |
| Same suite on a Windows host | 305 passed, 8 skipped (missing `dig`, NTFS symlink/exec-bit permissions — not failures) |
| Test files | 16 in `tests/` |
| Python files | 56 outside the virtualenv (18 `kitty/`, 19 `kuromi/`, 16 `tests/`, 2 shims, 1 script) |
| Static checks | `pyflakes` and `compileall` clean in both environments |
| Image sizes | ~770 MB / ~5.7 GB |
| Modules | 6 + 7 |

## Run it

```bash
# from the USB
./run_kitty.sh                      # or run_kitty.bat
./run_kitty.sh --shell              # bash inside the image
./run_kitty.sh --hostnet            # kitty-l2 profile, network_mode: host
./run_kitty.sh --once 2 --target https://in-scope.example --dry-run
./run_kuromi.sh --target 10.0.0.50 --dry-run
```

## Verify it (no target, no network)

```bash
python -m pip install -r requirements-dev.txt
python -m pytest tests -q
python -m pyflakes kitty kuromi tests kitty.py kuromi.py
python -m compileall -q kitty kuromi tests

# canonical run, inside the image
docker run --rm -v "$PWD:/work" -w /work --entrypoint /bin/bash kuromi:latest -lc \
  "/opt/kitty-venv/bin/python3 -m pytest tests -q -p no:cacheprovider"
```

## Limits, stated before anyone asks

- **The gates are friction plus an audit trail, not enforcement.** A determined operator can type
  the sentence. Enforcement lives outside the tool: the written scope, the egress path, the review
  that diffs the session log against the scope statement.
- **No seccomp profile, no read-only rootfs.** The container parses hostile responses with
  `NET_RAW`; named capabilities and `no-new-privileges` are the current mitigation, and both are
  things I would tighten next.
- **Redaction is a pattern scanner.** Known shapes are masked at one entry point; a novel encoding
  of a credential is not what that test covers.
- **The test baseline is dated.** 313 passed is a recorded run against a moving Kali base.
- **Nothing here is externally auditable.** No public repo, no licence file in the tree. Offer a
  live walkthrough instead of a link.
- **Engagement output stays out of version control and off this site.** `reports/` and `payloads/`
  contain client data; only the structure is described in these case files.

## Related

- [`../xammu/README.md`](../xammu/README.md) — same question, enforced by code instead of by a prompt
- [`../client-surface-audits/README.md`](../client-surface-audits/README.md) — the deliverable format
- Portfolio index: [`../../security.html`](../../security.html)
