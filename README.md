# kispatiznui.github.io

Personal portfolio of **Luis Felipe Martínez (Kispat)**, organised around two tracks:

- **Game design** — systems, loops, shipped builds.
- **Security engineering** — authored tooling and measured audits.

Live at <https://kispatiznui.github.io>.

## What this is

Plain static HTML, CSS and JavaScript. No framework, no build step, no bundler, no dependencies.
GitHub Pages publishes the repository root directly, so **what is on disk is byte-for-byte what is served**.

## Structure

```
/
├── index.html            Home (EN)
├── games.html            Game design hub (EN)
├── security.html         Security hub (EN)
├── writing.html          Article index (EN)
├── about.html            Profile, capabilities, gaps (EN)
├── *-es.html             Spanish mirrors of the five pages above
├── 404.html              GitHub Pages error page
├── cv-luis-martinez-{en,es}.html
├── cases/                One folder per security case file (EN + ES)
├── writing/              Long-form articles (EN + ES)
├── css/style.css         Single design system
├── js/main.js            Nav, scroll reveal, pointer glow, filters
├── assets/               favicon + images
├── robots.txt
└── sitemap.xml
```

## Design system

Two colour tracks on a near-black ground, so a reader always knows which discipline they are in:

| Token | Value | Meaning |
| --- | --- | --- |
| `--bg` | `#07080a` | page ground |
| `--game` / `--game-strong` | `#b3271e` / `#e0463a` | game-design track |
| `--sec` / `--sec-strong` | `#5f9dc4` / `#8cc6e8` | security track |
| `--ok` / `--warn` | `#4fb477` / `#d9a441` | verdict states |

Type: Archivo (display), Inter (body), JetBrains Mono (labels and identifiers).

Accessibility baseline: skip link, visible `:focus-visible` ring, `prefers-reduced-motion` and
`prefers-contrast: more` respected, semantic landmarks, `aria-current` on the active nav item,
`aria-pressed` on the filter buttons, and text contrast at WCAG AA on the composited background.

## Conventions used on purpose

- **Screenshots are real captures.** The only generated image on the site is the hero cover, and it is
  labelled as generated on the page itself.
- **Numbers are measured, not estimated.** Every figure traces to a run, a manifest or a file count that
  can be re-checked. Where a claim cannot be verified it is written as unverified instead of dropped.
- **Absences are stated.** No CVEs, no published bug-bounty IDs, no certifications held. Those limits are
  written on the pages rather than left for a reader to discover.
- **Client work is anonymised.** Engagements appear as generic descriptors, never as client names.
- **Bilingual with hreflang pairs.** EN and ES pages reference each other; the language switch never
  loses your place.

## Preview locally

Any static server from the repository root works:

```powershell
# PowerShell, from the repo root
python -m http.server 8000 --bind 127.0.0.1
# then open http://127.0.0.1:8000
```

## Editing

Change `css/style.css` tokens once and the whole site follows. Adding a page means adding its ES mirror,
its `hreflang` pair, and its entry in `sitemap.xml`.
