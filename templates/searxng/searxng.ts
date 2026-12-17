import { config, group, hex, service, template, valkey, type Bundle, type CheckedService, type EnvInput, type TemplateConfig, type TemplateSpec } from "../../src/helpers.ts";

const version = 1;
const publicUrl = "https://${{ PLOYZ_PUBLIC_DOMAIN }}/";
const privateUrl = "http://${{ PLOYZ_PRIVATE_DOMAIN }}:8080";

const engines = `engines:
  - name: brave
    disabled: false
`;

const privateSettings = `use_default_settings: true
ui:
  static_use_hash: true
search:
  formats:
    - html
    - json
${engines}`;

const settings = {
  private: privateSettings,
  internal: privateSettings,
  public: `use_default_settings: true
server:
  public_instance: true
ui:
  static_use_hash: true
search:
  formats:
    - html
${engines}`,
};

const limiter = `[botdetection]
trusted_proxies = [
  '127.0.0.0/8',
  '::1',
  '10.0.0.0/8',
  '172.16.0.0/12',
  '192.168.0.0/16',
  'fd00::/8',
]
`;

type Access = "private" | "public" | "internal";

/**
 * The SearXNG service and its settings: behind the Ployz login (`private`), open to everyone with its limiter on
 * (`public`, which also reads `cache`), or with no public address for another app in the template to search with
 * (`internal`, which answers JSON and exports `SEARXNG_URL`, its private address).
 */
export function searxngService(
  key: string,
  opts: { access: Access; configKey: string; cache?: Bundle<"REDIS_URL">; template?: { id: string; version: number } },
): { service: CheckedService; configs: TemplateConfig[] } {
  const baseUrl = opts.access === "internal" ? `${privateUrl}/` : publicUrl;
  const limiterEnv: Record<string, EnvInput> = opts.access === "public"
    ? { SEARXNG_LIMITER: "true", SEARXNG_VALKEY_URL: opts.cache!.env.REDIS_URL }
    : { SEARXNG_LIMITER: "false" };
  return {
    service: service(key, {
      image: "searxng/searxng:2026.12.6-410179429",
      ...(opts.template !== undefined ? { template: opts.template } : {}),
      healthcheck: { path: "/healthz", ...(opts.access === "internal" ? { port: 8080 } : {}) },
      ...(opts.access === "public"
        ? { public: { port: 8080 } }
        : opts.access === "private"
          ? { public: { port: 8080, login: true, appAuthOff: "SearXNG has no accounts or login of its own, so the Ployz login is what keeps the instance yours." } }
          : {}),
      env: {
        SEARXNG_PORT: "8080",
        SEARXNG_BASE_URL: baseUrl,
        SEARXNG_CONTACT_URL: baseUrl,
        SEARXNG_SECRET: hex(32),
        ...limiterEnv,
        ...(opts.access === "internal" ? { SEARXNG_URL: { value: privateUrl, exported: true } } : {}),
      },
    }),
    configs: [
      config(
        opts.configKey,
        [
          { name: "settings.yml", content: settings[opts.access] },
          { name: "limiter.toml", content: limiter },
        ],
        [{ service: key, path: "/etc/searxng" }],
      ),
    ],
  };
}

/**
 * SearXNG behind the Ployz login (`private`), or open to everyone with its limiter on (`public`). The public variant
 * only adds the `valkey` service the limiter needs and changes settings, so every member the private variant has keeps
 * its key and kind (rule 16).
 */
export function searxng(opts: { access: "private" | "public" }): TemplateSpec {
  const open = opts.access === "public";
  const cache = valkey("valkey");
  const app = searxngService("searxng", { access: opts.access, configKey: "config", cache, template: { id: "searxng", version } });

  return template({
    id: "searxng",
    version,
    ...(open ? {} : { requires: ["login"] }),
    appVersion: "2026.12",
    name: "SearXNG",
    description: "A private metasearch engine that sends your searches to Google, Brave, DuckDuckGo, Wikipedia and more without tracking you.",
    category: "search",
    icon: "searxng",
    services: open ? [app.service, cache.service] : [app.service],
    volumes: open ? cache.volumes : [],
    configs: app.configs,
    groups: [group("SearXNG", open ? ["searxng", "valkey"] : ["searxng"])],
  });
}
