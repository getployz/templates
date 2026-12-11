import { config, group, hex, service, template, valkey, type EnvInput, type TemplateSpec } from "../../src/helpers.ts";

const version = 1;
const publicUrl = "https://${{ PLOYZ_PUBLIC_DOMAIN }}/";

const engines = `engines:
  - name: brave
    disabled: false
`;

const settings = {
  private: `use_default_settings: true
ui:
  static_use_hash: true
search:
  formats:
    - html
    - json
${engines}`,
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

/**
 * SearXNG behind the Ployz login (`private`), or open to everyone with its limiter on (`public`). The public variant
 * only adds the `valkey` service the limiter needs and changes settings, so every member the private variant has keeps
 * its key and kind (rule 16).
 */
export function searxng(opts: { access: "private" | "public" }): TemplateSpec {
  const open = opts.access === "public";
  const cache = valkey("valkey");

  const limiterEnv: Record<string, EnvInput> = open
    ? { SEARXNG_LIMITER: "true", SEARXNG_VALKEY_URL: cache.env.REDIS_URL }
    : { SEARXNG_LIMITER: "false" };

  const app = service("searxng", {
    image: "searxng/searxng:2026.12.6-410179429",
    template: { id: "searxng", version },
    healthcheck: { path: "/healthz" },
    public: open
      ? { port: 8080 }
      : { port: 8080, login: true, appAuthOff: "SearXNG has no accounts or login of its own, so the Ployz login is what keeps the instance yours." },
    env: {
      SEARXNG_PORT: "8080",
      SEARXNG_BASE_URL: publicUrl,
      SEARXNG_CONTACT_URL: publicUrl,
      SEARXNG_SECRET: hex(32),
      ...limiterEnv,
    },
  });

  return template({
    id: "searxng",
    version,
    ...(open ? {} : { requires: ["login"] }),
    appVersion: "2026.12",
    name: "SearXNG",
    description: "A private metasearch engine that sends your searches to Google, Brave, DuckDuckGo, Wikipedia and more without tracking you.",
    category: "search",
    icon: "searxng",
    services: open ? [app, cache.service] : [app],
    volumes: open ? cache.volumes : [],
    configs: [
      config(
        "config",
        [
          { name: "settings.yml", content: settings[opts.access] },
          { name: "limiter.toml", content: limiter },
        ],
        [{ service: "searxng", path: "/etc/searxng" }],
      ),
    ],
    groups: [group("SearXNG", open ? ["searxng", "valkey"] : ["searxng"])],
  });
}
