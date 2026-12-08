# Contributing a template

Adding a template is a single PR with one new folder under `templates/<id>/`.

## Required files

1. **`templates/<id>/template.ts`**
   - Default export: `template({ ... })` using helpers from `../../src/helpers.ts`.
   - Optional named export: `meta` (`TemplateMeta` from `../../src/meta.ts`) with `tags`, `website`, `repository`, `docs`, and `author`.
   - `id` must match the folder name (`<id>`).
   - Pin explicit image versions (avoid `:latest`).
   - Use `${{ PLOYZ_PUBLIC_DOMAIN }}` for public URLs and `hex()` / `secret()` for generated secrets.
2. **`templates/<id>/icon.svg`**
   - Clean `24x24` SVG mark.
3. **`templates/<id>/README.md`**
   - Short overview of what the template deploys, any required inputs or first-login notes, and upstream links. This markdown is rendered both on GitHub and on the template's web page.

## Verify locally

```bash
pnpm install
pnpm check
pnpm build
```

You can also dry-run your compiled template directly against Ployz:

```bash
ployz template install --file dist/templates/<id>.json
```
