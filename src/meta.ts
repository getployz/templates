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
  /** Drives the page heading and title when `title` is unset, e.g. "n8n self hosted". */
  readonly primaryKeyword?: string;
  readonly secondaryKeywords?: readonly string[];
  /** Overrides the page title, e.g. "Self-host n8n on your own server". */
  readonly title?: string;
  /** Meta description, at most 160 characters. */
  readonly summary?: string;
  /** Markdown: what it is and who it's for. */
  readonly about?: string;
  /** Paid tools it replaces, with their price as shown on their pricing page. */
  readonly replaces?: readonly TemplateReplacement[];
  readonly minServer?: TemplateServerSize;
  /** Estimated server cost a month in USD, with what it assumes. */
  readonly monthlyCost?: TemplateMonthlyCost;
  /** Inline Markdown, one step each. */
  readonly firstSteps?: readonly string[];
  readonly faqs?: readonly TemplateFaq[];
  readonly screenshots?: readonly TemplateScreenshot[];
  /** SPDX expression read from the upstream LICENSE file, e.g. "MIT" or "AGPL-3.0-only"; `LicenseRef-<Name>` for a license SPDX doesn't list. */
  readonly license?: string;
  /** One plain sentence when the license isn't OSI open source (fair-code, source-available), saying what it allows. */
  readonly licenseNote?: string;
  /** YYYY-MM-DD the template was last deployed and checked. */
  readonly verified?: string;
  /** What the default build used on a real Server once its first run settled, from `docker stats` after about 2 minutes idle. */
  readonly measured?: TemplateMeasured;
  /** Other template ids, shown as "Pairs well with". */
  readonly pairsWith?: readonly string[];
}

export interface TemplateMeasured {
  /** YYYY-MM-DD of the reading, on or after `verified`. */
  readonly at: string;
  /** The services' idle memory added up, in MiB as `docker stats` reports it. */
  readonly idleMemoryMb: number;
  /** Idle memory in MiB per service key, every service of the default build. */
  readonly services: Readonly<Record<string, number>>;
  /** What the first run wrote to the template's volumes, in MiB on disk after ZFS compression. */
  readonly diskMb?: number;
}

export interface TemplateReplacement {
  readonly name: string;
  readonly url?: string;
  readonly price: string;
}

export interface TemplateServerSize {
  readonly cpus?: number;
  readonly memoryGb: number;
  readonly diskGb?: number;
}

export interface TemplateMonthlyCost {
  readonly usd: number;
  readonly note?: string;
}

export interface TemplateFaq {
  readonly q: string;
  readonly a: string;
}

export interface TemplateScreenshot {
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
}
