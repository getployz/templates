# Contributing a template

Adding a template is a single PR with one new folder under `templates/<id>/`. Every template meets [STANDARDS.md](STANDARDS.md); read it first.

## How to write a template

Umami ([templates/umami/template.ts](templates/umami/template.ts)) is the worked example: an app, its database, the app's own login, and a generated app secret.

1. **Learn the app's first run.** Read its Docker docs for the image, port, health endpoint, how it reads its database, and what a new user sees. Umami listens on 3000, answers `/api/heartbeat`, reads `DATABASE_URL`, and starts with `admin`/`umami`, which it makes you change (rule 2).
2. **Pick the login (rule 12).** Umami keeps its own accounts and has no trusted-header mode, so it gets no Ployz login. Grafana ([templates/grafana/template.ts](templates/grafana/template.ts)) is the other case: it signs people in from the Ployz user header, so it gets `login: { userHeader: "X-WEBAUTH-USER" }` and its own login form is off.
3. **Reuse the blocks it needs (rule 11):**

   ```ts
   const db = postgres("postgres", { database: "umami" });
   ```

4. **Write the app service.** Pick a major or minor image track (rule 5) and the app's own health check (rule 4). Read the database through the helper's exports (rule 8), and generate the app's secret (rule 7):

   ```ts
   const app = service("umami", {
     image: "ghcr.io/umami-software/umami:3",
     template: { id: "umami", version: 5 },
     healthcheck: { path: "/api/heartbeat", timeoutSeconds: 60 },
     public: { port: 3000 },
     env: {
       PORT: "3000",
       DATABASE_TYPE: "postgresql",
       DATABASE_URL: db.env.DATABASE_URL,
       APP_SECRET: hex(32),
     },
   });
   ```

5. **Assemble the template** with every service, volume and config, a canvas group, and the features it uses in `requires` (rule 14; Umami uses none):

   ```ts
   export default template({
     id: "umami",
     version: 5,
     appVersion: "3",
     name: "Umami",
     description: "Privacy-friendly website analytics without cookies, backed by PostgreSQL.",
     category: "analytics",
     icon: "umami",
     services: [app, db.service],
     volumes: db.volumes,
     groups: [group("Umami", ["umami", "postgres"])],
   });
   ```

6. **Write `meta`** with the first run in `firstSteps` (rules 3 and 15): open the address, the app's own sign-in, then adding the first website.
7. **Check it:** `pnpm build` and `pnpm install-check` (below), then install it from the dashboard on a real Server, deploy, and go through `firstSteps` as a new user. Set `meta.verified` to that day (rule 1), then run `pnpm check`, which fails until it's set.

## Required files

1. **`templates/<id>/template.ts`**
   - Default export: `template({ ... })` using helpers from `../../src/helpers.ts`.
   - Named export: `meta` (`TemplateMeta` from `../../src/meta.ts`) with `tags`, `website`, `repository`, `docs`, `author`, and the directory page fields (keywords, title, summary, FAQs, screenshots and the rest; see `src/meta.ts`). A screenshot `src` is a URL or a file name in the template folder, which the build publishes next to the icons.
   - `id` must match the folder name (`<id>`), and `version` starts at 1. A Service whose key is the template's id carries `template: { id, version }` with the same values.
2. **`templates/<id>/icon.svg`**
   - Clean `24x24` SVG mark.
3. **`templates/<id>/README.md`**
   - Short overview of what the template deploys, any required inputs or first-login notes, and upstream links. This markdown is rendered both on GitHub and on the template's web page.

## Variants

A template can offer variants a person picks under **Customize** (or `--variant` in the CLI), such as n8n alone or in queue mode with workers. Write one builder function and export `variants()` instead of `template()`:

```ts
export default variants({
  default: "single",
  variants: {
    single: { name: "Single", description: "One service does everything.", spec: n8n({ workers: 0 }) },
    queue: { name: "Queue with workers", description: "Workers run executions from a Redis queue.", spec: n8n({ workers: 2 }) },
  },
});
```

Each variant is a complete spec with the template's id and version; there are no conditionals in a spec. `variants()` names each spec and its own Services' stamps with the variant, so an install records which one it is. Variants keep the members they share identical in key and kind (rule 16), and their `requires` may differ. `meta`, the README and the icon are shared.

A data-store template builds its variants from [src/tracks.ts](src/tracks.ts) with `trackVariants("postgres", (version) => template({ …, appVersion: version, services: [postgres("postgres", { version }).service] }))`: one variant per supported upstream line, the default first (STANDARDS rule 5). To add or drop a line, edit src/tracks.ts and bump the template. A helper stamps its service with the engine template's version, so bumping an engine template also changes every app template that uses its helper: bump each one whose rendered spec changes, even when only the stamp did.

## Versions

A published version never changes. `pnpm build` writes each new version to `versions/<id>/<version>.json`, and each variant other than the default to `versions/<id>/<version>/<variant>.json`; commit them with the template. To change a published template, bump its `version` (and its Service's `template.version`). `pnpm check` refuses a spec that differs from its version's file.

## Adding a field

Ployz reads past fields it doesn't know, so a template can use an optional field as soon as ployz defines it: a Ployz release from before the field installs the template without it. When installing without the field would be wrong, name the field's feature in the template's `requires`, such as `requires: ["login"]`; a Ployz without that feature hides the template. The feature names are ployz's `TemplateFeature`, so `tsc` refuses one ployz doesn't define.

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
