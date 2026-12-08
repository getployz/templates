# Ployz Templates

Official and community application templates for [Ployz](https://github.com/getployz/ployz), published directly to GitHub Pages.

## Endpoints

- `https://getployz.github.io/templates/specs.json` — compiled `TemplateSpec[]` consumed by Ployz Cloud and the `ployz` CLI.
- `https://getployz.github.io/templates/catalog.json` — full catalog with SEO metadata, `README.md` content, and icon URLs.
- `https://getployz.github.io/templates/templates/<id>.json` — individual template spec usable with `ployz template install --file`.
- `https://getployz.github.io/templates/icons/<id>.svg` — template SVG icons.

## Repository layout

Every template lives in a single folder with three files:

```text
templates/<id>/
├── template.ts   # TemplateSpec definition + optional meta export
├── icon.svg      # 24x24 SVG logo
└── README.md     # Overview, environment notes, and SEO page content
```

## Local commands

```bash
pnpm install
pnpm check   # typecheck + validate all template folders
pnpm build   # emit dist/ for GitHub Pages
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) to add or update a template.
