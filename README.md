# Ployz Templates

Official and community application templates for [Ployz](https://github.com/getployz/ployz), published directly to GitHub Pages.

## Endpoints

- `https://getployz.github.io/templates/index.json` — the catalog Ployz reads: each template's latest version, its `requires`, name, `kind` (`database` for a data store, omitted for any other template), category and icon path. Ployz hides a template that requires a feature it doesn't have.
- `https://getployz.github.io/templates/templates/<id>/<version>.json` — one version's `TemplateSpec`, never changed once published. For a template with variants, `index.json` lists them under `variants`, the default first; this file is the default's spec, so a Ployz from before variants installs it, and `templates/<id>/<version>/<variant>.json` holds each other variant's.
- `https://getployz.github.io/templates/icons/<id>.svg` — template SVG icons.
- `https://getployz.github.io/templates/catalog.json` — full catalog with SEO metadata, `README.md` content, and icon URLs, for the ployz.dev directory.

## Repository layout

Every template lives in a single folder with three files:

```text
templates/<id>/
├── template.ts   # TemplateSpec definition + optional meta export
├── icon.svg      # 24x24 SVG logo
└── README.md     # Overview, environment notes, and SEO page content

versions/<id>/<version>.json            # every published version, frozen
versions/<id>/<version>/<variant>.json  # each non-default variant of it
```

## Local commands

```bash
pnpm install
pnpm check   # typecheck + validate all template folders
pnpm build   # emit dist/ for GitHub Pages
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) to add or update a template.
