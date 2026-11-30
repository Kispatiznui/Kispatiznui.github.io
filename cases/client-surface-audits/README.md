# CASE-06 — Client surface audits · the practice and its own audit

| Field | Value |
| --- | --- |
| Stack audited | Python 3 · FastAPI · Jinja2 · SQLAlchemy · Alembic · PostgreSQL · Docker · Electron |
| Reports | 4 dated audits (2026-11-02, 2026-11-04 ×2, 2026-11-05), pinned to commits |
| Worst result | 0 critical · 2 high · 7 medium · 10 low · 7 informational |
| Control matrix | 47 controls — 20 implemented · 14 partial · 10 absent · 3 vendor/unverified |
| Method set | 13 documents · 2,926 lines · 22-section report template · 9 audit phases |
| Tests | 289 collected on the web service, 96 on the internal platform (2026-11-30) |
| CI | 6 jobs — gitleaks, `bash -n`, ruff + alembic + pytest, prod import, pip-audit + lockfile diff, npm audit + CSS diff |
| Client data | **Not published.** No client name, host or finding appears on the site |
| Case page | `cases/client-surface-audits/index.html` (EN) · `index-es.html` (ES) |

## One paragraph

I run a web security audit practice, and its client reports do not belong on a portfolio. What does
belong there is the machinery and one applied instance of it: thirteen method documents written before
the first test, a report template that forces every finding to carry a reproduction, an owner and
retest criteria, and four audits of the system that actually serves me — including the two highs that
argue against my own design, the availability column that reads 1 of 11, and the unsigned installer
recorded as blocked rather than dropped.

## What the four reports cover

```text
2026-11-02  AUDITORIA_IZKUTNA_20261102.md      commit ae86867   verdict RED
            boot-time drop_all(), 6 templates referenced by routers that did not exist,
            python-multipart undeclared → every form POST returned 500

2026-11-04  AUDITORIA_IZKUTNA_20261104.md      commit 04c277c   verdict DARK AMBER
            Wompi checkout working end to end; database still reset on deploy,
            report generator injected a sample finding, no transactional mail in prod

2026-11-04  AUDITORIA_SEGURIDAD_2026-11-04.md  code + config    0C · 2A · 7M · 10B · 7I
            OWASP Top 10:2025 + ASVS 5.0 L2, manual review, pip-audit 2.10.1, npm audit
            highs: unsigned third-party JS on every authenticated page under a permissive CSP;
                   the internal platform's WebSocket never checked chat.write

2026-11-05  AUDITORIA_INTEGRAL_20261105.md     prod config      3A · 7M · 3B open
            4 highs + 3 mediums closed inside the same pass; verification recorded:
            169 passed / 2 skipped, ruff clean, no known vulnerable dependency
```

All four are ignored by `.gitignore:18` (`AUDITORIA_*.md`) or live outside any repository, so they
cannot enter a commit by accident.

## The five finding states

| State | Required evidence |
| --- | --- |
| Corrected | Root cause gone, original PoC fails, regression shown |
| Partially corrected | Impact reduced, remaining path described, new PoC attached |
| Not corrected | Unchanged, confirmed by retest or by the client |
| Not verifiable | Access, environment or a change made it untestable — reason and missing condition stated |
| Out of scope | Asset or test was never in the written scope |

The rule under the table: a client saying it is fixed is not evidence that it is fixed.

## Live evidence (measured 2026-11-30)

`https://izkuna.site/` answers 200 with CSP `script-src 'self' 'nonce-…'` and
`frame-ancestors 'none'`, HSTS `max-age=31536000; includeSubDomains; preload`, `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a
`Permissions-Policy` that denies camera, microphone, geolocation and grants payment only.
`/sample-report` answers 200 at 20,944 bytes — the same document an engagement ships, with fictional data.

## Limits stated on the page

- Author and auditor were the same person; checklists and pinned commits mitigate, they do not replace independence.
- No client engagement evidence is publishable, so the deliverable shown is a sample.
- No certification (ISO 27001 / SOC 2 / OSCP) and no insurance policy — the method document forbids claiming either.
- No exploitation, fuzzing, load or social engineering in the four reports; they are code and configuration review plus dependency audit.
- Three controls belong to vendors (hosting, database, mail) and are marked as such rather than counted as mine.
