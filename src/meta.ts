/**
 * Optional directory and SEO metadata exported alongside a template's default `TemplateSpec`.
 * Matches the lightweight asset model used for per-template landing pages (`/templates/<id>`).
 */
export interface TemplateMeta {
  /** Short tags for search and filtering, e.g. ["postgres", "database", "sql"]. */
  readonly tags?: readonly string[];
  /** Official project homepage URL. */
  readonly website?: string;
  /** Official source repository URL. */
  readonly repository?: string;
  /** Official documentation URL. */
  readonly docs?: string;
  /** GitHub handle of the template maintainer, e.g. "getployz". */
  readonly author?: string;
}
