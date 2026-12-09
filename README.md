# Ployz Templates

Official and community application templates for [Ployz](https://github.com/getployz/ployz), published directly to GitHub Pages.

## Endpoints

- `https://getployz.github.io/templates/index.json` — the catalog Ployz reads: each template's latest version, its `schema`, name, category and icon path. Ployz hides a template whose `schema` it doesn't read.
- `https://getployz.github.io/templates/templates/<id>/<version>.json` — one version's `TemplateSpec`, never changed once published.
- `https://getployz.github.io/templates/icons/<id>.svg` — template SVG icons.
- `https://getployz.github.io/templates/catalog.json` — full catalog with SEO metadata, `README.md` content, and icon URLs, for the ployz.dev directory.
- `https://getployz.github.io/templates/specs.json` and `templates/<id>.json` — the latest specs as one array and one file each, which ployz v0.4.1 and earlier read. They go once no supported ployz release reads them.

## Repository layout

Every template lives in a single folder with three files:

```text
templates/<id>/
├── template.ts   # TemplateSpec definition + optional meta export
├── icon.svg      # 24x24 SVG logo
└── README.md     # Overview, environment notes, and SEO page content

versions/<id>/<version>.json  # every published version, frozen
```

## Local commands

```bash
pnpm install
pnpm check   # typecheck + validate all template folders
pnpm build   # emit dist/ for GitHub Pages
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) to add or update a template.
