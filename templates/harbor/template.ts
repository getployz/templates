import { readFileSync } from "node:fs";
import type { TemplateMeta } from "../../src/meta.ts";
import { config, group, input, inputRef, postgres, redis, ref, rustfs, secret, service, template } from "../../src/helpers.ts";

const version = 2;
const release = "v2.16.0";
const file = (name: string) => readFileSync(new URL(`./files/${name}`, import.meta.url), "utf8");

const db = postgres("postgres", { database: "registry", settings: { max_connections: "900" } });
const cache = redis("redis");
const s3 = rustfs("s3", { buckets: "harbor", sizeGb: 10 });

const coreUrl = "http://${{ core.PLOYZ_PRIVATE_DOMAIN }}:8080";
const registryUrl = "http://${{ registry.PLOYZ_PRIVATE_DOMAIN }}:5000";
const registryctlUrl = "http://${{ registryctl.PLOYZ_PRIVATE_DOMAIN }}:8080";
const jobserviceUrl = "http://${{ jobservice.PLOYZ_PRIVATE_DOMAIN }}:8080";
const redisDb = (index: number) => `${cache.env.REDIS_URL}/${index}?idle_timeout_seconds=30`;

const registryStorage = {
  REGISTRY_STORAGE_S3_REGIONENDPOINT: s3.env.S3_ENDPOINT,
  REGISTRY_STORAGE_S3_REGION: s3.env.S3_REGION,
  REGISTRY_STORAGE_S3_ACCESSKEY: s3.env.S3_ACCESS_KEY_ID,
  REGISTRY_STORAGE_S3_SECRETKEY: s3.env.S3_SECRET_ACCESS_KEY,
  REGISTRY_REDIS_ADDR: `${cache.env.REDISHOST}:${cache.env.REDISPORT}`,
  REGISTRY_REDIS_PASSWORD: cache.env.REDISPASSWORD,
};

/**
 * Harbor's nginx in front of the portal and core, as a Caddy route table. It also serves the htpasswd line the registry
 * checks core's requests against on its private port 9000: the registry only takes bcrypt, and of the images here only
 * Caddy can make one.
 */
const proxy = service("harbor", {
  image: "caddy:2",
  template: { id: "harbor", version },
  replaceEntrypoint: true,
  startCommand: [
    "sh",
    "-c",
    'REGISTRY_HTPASSWD="$(printf %s "$REGISTRY_PASSWORD" | caddy hash-password --algorithm bcrypt --bcrypt-cost 10)" && export REGISTRY_HTPASSWD && exec caddy run --config /etc/harbor/Caddyfile --adapter caddyfile',
  ],
  healthcheck: { path: "/health", port: 9000, timeoutSeconds: 60 },
  public: { port: 8080 },
  env: {
    HARBOR_URL: { value: "https://${{ PLOYZ_PUBLIC_DOMAIN }}", exported: true },
    HARBOR_CORE: "${{ core.PLOYZ_PRIVATE_DOMAIN }}:8080",
    HARBOR_PORTAL: "${{ portal.PLOYZ_PRIVATE_DOMAIN }}:8080",
    REGISTRY_PASSWORD: ref("core", "REGISTRY_CREDENTIAL_PASSWORD"),
  },
});

/**
 * Core signs registry tokens with an RSA key only it reads, made fresh at each start; a token lives 30 minutes and the
 * client asks for a new one when core refuses it. Keep core at one replica, since each replica would sign with its own key.
 */
const core = service("core", {
  image: `goharbor/harbor-core:${release}`,
  replaceEntrypoint: true,
  startCommand: [
    "sh",
    "-c",
    'mkdir -p /tmp/harbor && printf %s "$HARBOR_SECRET_KEY" > /tmp/harbor/key && openssl genrsa -traditional -out /tmp/harbor/private_key.pem 2048 2>/dev/null && exec /harbor/entrypoint.sh',
  ],
  healthcheck: { path: "/api/v2.0/ping", timeoutSeconds: 300 },
  env: {
    PORT: "8080",
    CONFIG_PATH: "/etc/core/app.conf",
    KEY_PATH: "/tmp/harbor/key",
    TOKEN_PRIVATE_KEY_PATH: "/tmp/harbor/private_key.pem",
    LOG_LEVEL: "info",
    EXT_ENDPOINT: ref("harbor", "HARBOR_URL"),
    DATABASE_TYPE: "postgresql",
    POSTGRESQL_HOST: db.env.PGHOST,
    POSTGRESQL_PORT: db.env.PGPORT,
    POSTGRESQL_USERNAME: db.env.PGUSER,
    POSTGRESQL_PASSWORD: db.env.PGPASSWORD,
    POSTGRESQL_DATABASE: db.env.PGDATABASE,
    POSTGRESQL_SSLMODE: "require",
    POSTGRESQL_MAX_IDLE_CONNS: "100",
    POSTGRESQL_MAX_OPEN_CONNS: "900",
    _REDIS_URL_CORE: redisDb(0),
    _REDIS_URL_REG: redisDb(2),
    CHART_CACHE_DRIVER: "redis",
    CORE_URL: coreUrl,
    CORE_LOCAL_URL: "http://127.0.0.1:8080",
    TOKEN_SERVICE_URL: `${coreUrl}/service/token`,
    PORTAL_URL: "http://${{ portal.PLOYZ_PRIVATE_DOMAIN }}:8080",
    REGISTRY_URL: registryUrl,
    REGISTRY_CONTROLLER_URL: registryctlUrl,
    JOBSERVICE_URL: jobserviceUrl,
    REGISTRY_STORAGE_PROVIDER_NAME: "s3",
    REGISTRY_CREDENTIAL_USERNAME: { value: "harbor_registry_user", exported: true },
    REGISTRY_CREDENTIAL_PASSWORD: { value: secret(32), exported: true },
    WITH_TRIVY: "false",
    PERMITTED_REGISTRY_TYPES_FOR_PROXY_CACHE: "docker-hub,harbor,azure-acr,ali-acr,aws-ecr,google-gcr,docker-registry,github-ghcr,jfrog-artifactory",
    REPLICATION_ADAPTER_WHITELIST: "ali-acr,aws-ecr,azure-acr,docker-hub,docker-registry,github-ghcr,google-gcr,harbor,huawei-SWR,jfrog-artifactory,tencent-tcr,volcengine-cr",
    HARBOR_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    HARBOR_SECRET_KEY: secret(16),
    CSRF_KEY: secret(32),
    CORE_SECRET: { value: secret(32), exported: true },
    JOBSERVICE_SECRET: { value: secret(32), exported: true },
  },
});

const portal = service("portal", {
  image: `goharbor/harbor-portal:${release}`,
  startCommand: ["nginx", "-c", "/etc/harbor-portal/nginx.conf", "-g", "daemon off;"],
  healthcheck: { path: "/", port: 8080, timeoutSeconds: 120 },
});

/** Jobservice reads its settings from core when it starts and exits if core isn't up yet, so it waits for core first. */
const jobservice = service("jobservice", {
  image: `goharbor/harbor-jobservice:${release}`,
  replaceEntrypoint: true,
  startCommand: ["sh", "-c", 'until curl -fsS -o /dev/null "$CORE_URL/api/v2.0/ping"; do sleep 2; done && exec /harbor/entrypoint.sh'],
  healthcheck: { path: "/api/v1/stats", port: 8080, timeoutSeconds: 300 },
  env: {
    LOG_LEVEL: "info",
    CORE_URL: coreUrl,
    TOKEN_SERVICE_URL: `${coreUrl}/service/token`,
    REGISTRY_URL: registryUrl,
    REGISTRY_CONTROLLER_URL: registryctlUrl,
    REGISTRY_CREDENTIAL_USERNAME: ref("core", "REGISTRY_CREDENTIAL_USERNAME"),
    REGISTRY_CREDENTIAL_PASSWORD: ref("core", "REGISTRY_CREDENTIAL_PASSWORD"),
    JOB_SERVICE_POOL_REDIS_URL: redisDb(1),
    CORE_SECRET: ref("core", "CORE_SECRET"),
    JOBSERVICE_SECRET: ref("core", "JOBSERVICE_SECRET"),
  },
});

const registry = service("registry", {
  image: `goharbor/registry-photon:${release}`,
  replaceEntrypoint: true,
  startCommand: [
    "sh",
    "-c",
    'mkdir -p /tmp/registry && until curl -fsS -o /tmp/registry/passwd "$HTPASSWD_URL"; do sleep 2; done && exec /home/harbor/entrypoint.sh',
  ],
  healthcheck: { path: "/", port: 5000, timeoutSeconds: 300 },
  env: {
    HTPASSWD_URL: "http://${{ harbor.PLOYZ_PRIVATE_DOMAIN }}:9000/htpasswd",
    REGISTRY_HTTP_SECRET: secret(32),
    ...registryStorage,
  },
});

const registryctl = service("registryctl", {
  image: `goharbor/harbor-registryctl:${release}`,
  healthcheck: { path: "/api/health", port: 8080, timeoutSeconds: 120 },
  env: {
    CORE_SECRET: ref("core", "CORE_SECRET"),
    JOBSERVICE_SECRET: ref("core", "JOBSERVICE_SECRET"),
    ...registryStorage,
  },
});

export default template({
  id: "harbor",
  version,
  requires: ["healthcheck_port"],
  appVersion: "2.16",
  name: "Harbor",
  description: "A private container registry with projects, user roles, robot accounts, replication and a web portal, storing images in S3.",
  category: "devtools",
  icon: "harbor",
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Harbor admin password",
      hint: "The password for Harbor's `admin` user. 8 to 128 characters, with at least one capital letter, one small letter and one digit.",
      minLength: 8,
      maxLength: 128,
      pattern: ".*[A-Z].*[a-z].*[0-9].*|.*[A-Z].*[0-9].*[a-z].*|.*[a-z].*[A-Z].*[0-9].*|.*[a-z].*[0-9].*[A-Z].*|.*[0-9].*[A-Z].*[a-z].*|.*[0-9].*[a-z].*[A-Z].*",
    }),
  ],
  services: [proxy, core, portal, jobservice, registry, registryctl, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [
    config("proxy-config", [{ name: "Caddyfile", content: file("Caddyfile") }], [{ service: "harbor", path: "/etc/harbor" }]),
    config("core-config", [{ name: "app.conf", content: "appname = Harbor\nrunmode = prod\nenablegzip = true\n\n[prod]\nhttpport = 8080\n" }], [{ service: "core", path: "/etc/core" }]),
    config("portal-config", [{ name: "nginx.conf", content: file("portal.conf") }], [{ service: "portal", path: "/etc/harbor-portal" }]),
    config("jobservice-config", [{ name: "config.yml", content: file("jobservice.yml") }], [{ service: "jobservice", path: "/etc/jobservice" }]),
    config(
      "registry-config",
      [{ name: "config.yml", content: file("registry.yml") }],
      [
        { service: "registry", path: "/etc/registry" },
        { service: "registryctl", path: "/etc/registry" },
      ],
    ),
    config("registryctl-config", [{ name: "config.yml", content: file("registryctl.yml") }], [{ service: "registryctl", path: "/etc/registryctl" }]),
    ...s3.configs,
  ],
  groups: [group("Harbor", ["harbor", "core", "portal", "jobservice", "registry", "registryctl", "postgres", "redis", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["harbor", "container registry", "docker registry", "oci registry", "helm charts", "devops", "s3", "postgres"],
  website: "https://goharbor.io",
  repository: "https://github.com/goharbor/harbor",
  docs: "https://goharbor.io/docs/",
  author: "getployz",
  primaryKeyword: "harbor docker registry",
  secondaryKeywords: ["self hosted docker registry", "harbor container registry", "private docker registry", "harbor docker compose", "deploy harbor", "docker hub alternative"],
  title: "Self-host Harbor, a private container registry",
  summary: "Run Harbor on your own server: a private Docker and OCI registry with projects, roles, robot accounts and replication, storing images in S3.",
  about:
    "Harbor is a container registry from the CNCF, the same project behind many companies' internal registries. You `docker push` and `docker pull` images and Helm charts to your own address, group them into projects with members and roles, hand CI robot accounts with scoped tokens, and set quotas, tag retention and immutability rules. Harbor can also replicate images to and from Docker Hub, GHCR, ECR and other registries, and act as a pull-through cache so your servers stop hitting Docker Hub's rate limits.\n\nThis template runs Harbor's own services from its official images: core, the web portal, jobservice, the registry and registryctl, on PostgreSQL and Redis. Image layers go to an S3 store (RustFS), so none of the Harbor services keeps anything on disk. Ployz gives it an https address, which is what `docker login` needs.",
  replaces: [
    { name: "Docker Hub Team", url: "https://www.docker.com/pricing/", price: "$15 per user a month" },
    { name: "GitHub Packages (private, over the free allowance)", url: "https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-packages/about-billing-for-github-packages", price: "$0.25 per GB a month plus $0.50 per GB transferred" },
  ],
  minServer: { cpus: 2, memoryGb: 4, diskGb: 40 },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Harbor asks for 2 CPUs and 4 GB of memory; pick a server with more disk for many images.",
  },
  firstSteps: [
    "When you install, enter a password for Harbor's `admin` user: 8 to 128 characters with a capital letter, a small letter and a digit. Once the deploy finishes, open the address shown on the harbor service in the dashboard.",
    "Sign in to Harbor as `admin` with that password.",
    "Choose **New Project**, name it (for example `demo`) and choose **OK**.",
    "On your computer, run `docker login` with your Harbor address and the same user, then push an image tagged `<your Harbor address>/demo/<image>:<tag>`. It appears under the project's **Repositories**, ready to pull from any server.",
  ],
  faqs: [
    {
      q: "Is self-hosted Harbor free?",
      a: "Yes. Harbor is open source under the Apache 2.0 license and a CNCF graduated project, with no paid edition. You pay only for the server and its disk.",
    },
    {
      q: "How do I push an image to Harbor?",
      a: "Create a project in Harbor, then run `docker login <your Harbor address>` and sign in with your Harbor user. Tag the image with the address and project, such as `docker tag myapp <your Harbor address>/demo/myapp:1`, and run `docker push` with that name. `docker pull` works the same way. For CI, create a robot account under the project's **Robot Accounts** and use its name and secret instead of your password.",
    },
    {
      q: "Who can sign in to Harbor?",
      a: "Only users Harbor knows. The template creates `admin` with the password you enter at install, and self-registration is off, so the admin adds everyone else under **Administration** → **Users**, or connects LDAP or OIDC under **Configuration** → **Authentication**. There's no Ployz login in front of Harbor, because `docker login`, CI jobs and robot accounts sign in with Harbor's own accounts. A public project lets anyone pull its images without signing in.",
    },
    {
      q: "Where are my images stored?",
      a: "In the `harbor` bucket of the s3 service, a RustFS store on the `s3-data` volume. The volume starts at 10 GB. Grow it any time in the dashboard under the volume's **Settings** → **Storage limit** → **Grow**. Deleting an image only marks its layers; run **Administration** → **Clean Up** → **GC Now** (or schedule it there) to free the space.",
    },
    {
      q: "Can Ployz deploy images from my Harbor?",
      a: "Yes. Use the image's full name, such as `<your Harbor address>/demo/myapp:1`, as a service's image. A public project needs nothing more. For a private project, open the service's **Settings** → **Source**, choose **Add credentials** under **Registry credentials**, and enter a Harbor robot account's name and secret.",
    },
    {
      q: "Does it include vulnerability scanning?",
      a: "Not yet. Harbor's Trivy scanner is left out to keep the template light, so artifacts show **Unsupported** under **Vulnerabilities**. Everything else, from replication and proxy caches to retention, quotas, signatures and webhooks, works.",
    },
    {
      q: "Can Harbor cache Docker Hub?",
      a: "Yes. Add Docker Hub under **Administration** → **Registries**, then create a project with **Proxy Cache** on and that registry. Pull through it as `<your Harbor address>/<project>/library/nginx:latest`, and Harbor keeps a copy, so repeated pulls don't count against Docker Hub's rate limit.",
    },
    {
      q: "How is this different from Harbor's own installer?",
      a: "It runs the same services from the same `goharbor` images: core, portal, jobservice, registry and registryctl, on PostgreSQL and Redis. Three things change. Caddy takes the place of Harbor's nginx, Ployz serves https with its own certificate, and image layers go to S3 instead of a local folder. There's no `harbor.yml` to edit or `prepare` script to run: the secrets Harbor's installer generates are generated at install and sealed.",
    },
    {
      q: "How do I change the admin password?",
      a: "In Harbor, under **admin** → **Change Password**. Harbor reads the password you entered at install only on its first start, so changing it in the dashboard later does nothing. To reset another user's password, use **Administration** → **Users** → **Reset Password**; Harbor sends no reset email.",
    },
  ],
  pairsWith: ["gitea", "forgejo", "gitlab"],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 261,
    services: {
      harbor: 31,
      core: 52,
      portal: 13,
      jobservice: 19,
      registry: 13,
      registryctl: 15,
      postgres: 76,
      redis: 6,
      s3: 36,
    },
    diskMb: 15,
  },
};
