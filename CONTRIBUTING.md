# Contributing a template

Adding a template is a single PR with one new folder under `templates/<id>/`. Every template meets [STANDARDS.md](STANDARDS.md); read it first.

## Required files

1. **`templates/<id>/template.ts`**
   - Default export: `template({ ... })` using helpers from `../../src/helpers.ts`.
   - Optional named export: `meta` (`TemplateMeta` from `../../src/meta.ts`) with `tags`, `website`, `repository`, `docs`, `author`, and the directory page fields (keywords, title, summary, FAQs, screenshots and the rest; see `src/meta.ts`). A screenshot `src` is a URL or a file name in the template folder, which the build publishes next to the icons.
   - `id` must match the folder name (`<id>`), and `version` starts at 1. A Service whose key is the template's id carries `template: { id, version }` with the same values.
2. **`templates/<id>/icon.svg`**
   - Clean `24x24` SVG mark.
3. **`templates/<id>/README.md`**
   - Short overview of what the template deploys, any required inputs or first-login notes, and upstream links. This markdown is rendered both on GitHub and on the template's web page.

## Versions

A published version never changes. `pnpm build` writes each new version to `versions/<id>/<version>.json`; commit that file with the template. To change a published template, bump its `version` (and its Service's `template.version`). `pnpm check` refuses a spec that differs from its version's file.

## Adding a field

Ployz reads past fields it doesn't know, so a template can use an optional field as soon as ployz defines it: a Ployz release from before the field installs the template without it. When installing without the field would be wrong, name the field's feature in the template's `requires`, such as `requires: ["auth-gate"]`; a Ployz without that feature hides the template. The feature names are ployz's `TemplateFeature`, so `pnpm check` refuses one ployz doesn't define.

## Types

The template format belongs to ployz. `pnpm types` fetches ployz's generated `templates/template-spec.d.ts` at the commit named in `package.json`'s `ployz` field, and `pnpm check` type-checks every template against it. Set `PLOYZ_CHECKOUT=../ployz` to try a type change from a local ployz checkout.

## Verify locally

```bash
pnpm install
pnpm check
pnpm build
pnpm install-check
```

`pnpm install-check` needs Rust. It installs every template in `dist/` with ployz's own validator and planner at the pinned commit, as CI does, and prints ployz's refusal for any template ployz wouldn't install. Set `PLOYZ_CHECKOUT=../ployz` to check against a local ployz checkout.

You can also dry-run your compiled template directly against Ployz:

```bash
ployz template install --file versions/<id>/<version>.json
PLOYZ_TEMPLATES_URL=http://localhost:8000/index.json ployz template ls   # after: python3 -m http.server -d dist
```
