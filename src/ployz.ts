/**
 * The template format, as ployz defines it. `pnpm types` fetches ployz's generated declarations at the commit named in
 * package.json's `ployz` field, so a template that doesn't match what ployz reads fails `pnpm check`.
 */
export type * from "./template-spec.d.ts";
