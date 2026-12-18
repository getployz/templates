import { readdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { clickhouse, dragonfly, elasticsearch, generatedMark, kafka, mariadb, meilisearch, memcached, mongodb, mssql, mysql, nats, ollama, opensearch, postgres, qdrant, rabbitmq, redis, rustfs, seaweedfs, surrealdb, temporal, traceGenerated, typesense, valkey, weaviate, type Bundle, type TemplateVariants } from "../src/helpers.ts";
import type { TemplateMeta } from "../src/meta.ts";
import type { TemplateFeature, TemplateService, TemplateSpec } from "../src/ployz.ts";
import { lineTag, tracks, variantId, type Engine, type EngineId } from "../src/tracks.ts";

/** Checks the rules in STANDARDS.md that a machine can check. Rule numbers match STANDARDS.md. */

/**
 * Violations from before a rule was checked, each with the thread that fixes it. Each entry covers one occurrence. Any
 * other violation fails, and so does an entry that no longer matches one, so the list only shrinks.
 */
const pending: [violation: string, reason: string][] = [
  ["mongodb: rule 3: meta.firstSteps uses `ployz service port-forward mongodb 27017:27017`", "no dashboard path to a database from a laptop yet"],
  ["mongodb: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["mongodb: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.firstSteps uses `ployz service port-forward mysql 3306:3306`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["mysql: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.firstSteps uses `ployz service port-forward postgres 5432:5432`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["postgres: rule 3: meta.faqs uses `ployz exec -T postgres -- pg_dump --format=custom > postgres.dump`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.firstSteps uses `ployz service port-forward redis 6379:6379`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.faqs uses `ployz service port-forward`", "no dashboard path to a database from a laptop yet"],
  ["redis: rule 3: meta.faqs uses `ployz exec`", "no dashboard path to a database from a laptop yet"],
];

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templatesDir = join(root, "templates");

const cliCommands = /\bployz\s+(?:get|exec|service\s+port-forward|port-forward)\b[^`\n]*/g;
const imageTrack = /^(?:v|version-)?\d+(?:\.\d+)?(?:\.x)?(?:[-_][a-z0-9][a-z0-9._-]*)?$/i;
/** Publishers that tag only full versions, so a full version is the narrowest pin there is. */
const onlyFullVersions: Record<string, string> = {
  "getlago/api": "Lago publishes only full release tags (v1.58.0) and latest, and asks for the API and front on the same release",
  "getlago/front": "Lago publishes only full release tags (v1.58.0) and latest, on the same release as its API",
  "guacamole/guacamole": "Apache Guacamole publishes only full release tags (1.6.0), release candidates and latest",
  "guacamole/guacd": "Apache Guacamole publishes guacd only as full release tags (1.6.0), release candidates and latest",
  "usesend/usesend": "useSend publishes only full release tags such as v1.11.1, a tag per commit and latest",
  "getfider/fider": "Fider publishes only full release tags (v0.42.0), a tag per commit and pull request, main and stable",
  "leantime/leantime": "Leantime publishes only full release tags (3.18.0) and latest",
  "ghcr.io/wekan/wekan": "WeKan publishes only full release tags (v13.72) and latest",
  "lakhansamani/authorizer": "Authorizer publishes only full release tags such as 2.5.3, release candidates and latest",
  "ghcr.io/marimo-team/marimo": "marimo publishes only full release tags (0.26.1), each also as -data and -sql with more packages, plus latest and a tag per commit",
  "influxdata/influxdb3-ui": "InfluxData publishes InfluxDB 3 Explorer only as full versions such as 1.12.0, plus latest and per-commit builds",
  "apache/kafka": "Apache publishes no major or minor tags",
  "jhumanj/opnform-api": "OpnForm publishes only full release tags (2.8.9), buildcache and latest",
  "jhumanj/opnform-client": "OpnForm publishes only full release tags (2.8.9), per-architecture buildcache and latest",
  "mageai/mageai": "Mage publishes only full release tags (0.9.81), each also per Python version, plus QA builds, feature-branch builds and latest",
  "apache/answer": "Apache publishes Answer only as full release tags (2.0.3), release candidates and latest",
  "tolgee/tolgee": "Tolgee publishes only full release tags (v3.263.1), several a week, plus latest",
  "privatebin/nginx-fpm-alpine": "PrivateBin publishes only full release tags (2.1.1), rebuilt on each Alpine fix, plus per-Alpine pins, stable, nightly, edge and latest",
  "ghcr.io/remsky/kokoro-fastapi-cpu": "Kokoro-FastAPI publishes only full release tags (v0.10.0), each also per architecture, plus latest and latest-slim",
  "jgraph/drawio": "draw.io publishes only full release tags (32.8.8), plus latest and dev",
  "jaegertracing/jaeger": "Jaeger publishes only full release tags (2.23.0), plus latest",
  "kafbat/kafka-ui": "Kafbat publishes only full release tags (v1.5.1), a tag per commit, main and latest",
  "appwrite/new": "Appwrite publishes its Console only as full builds such as 1.2.401-self-hosted, and pins one per Appwrite release",
  "letta/letta": "Letta publishes only full release tags such as 0.34.104, several a week, and latest",
  "appwrite/geo": "Appwrite publishes its geo service only as full release tags such as 0.3.2",
  "apache/airflow": "Apache Airflow publishes only full release tags, each also per Python version and slim, and latest",
  "b3log/siyuan": "SiYuan publishes only full release tags (v3.9.0), alphas, betas, release candidates and latest",
  "codercom/code-server": "Coder publishes no major or minor tags",
  "ghcr.io/stackblitz-labs/bolt.diy": "bolt.diy publishes only full release tags (v1.0.3), stable, main, latest and a tag per commit",
  "ghcr.io/we-promise/sure": "Sure publishes only dated release tags (2026.12.9), older full versions with alphas, release candidates and hotfixes, nightlies, stable and latest",
  "ghcr.io/presenton/presenton": "Presenton publishes only beta release tags (v0.9.13-beta), each also per architecture, plus dev and latest",
  "databasus/databasus": "Databasus publishes only full release tags (v3.81.0), a tag per commit and latest",
  "dagster/dagster-k8s": "Dagster publishes only full release tags and latest",
  "evoapicloud/evolution-api": "Evolution API publishes only full release tags such as v2.3.8, release candidates, homolog and latest",
  "bellamy/wallos": "Wallos publishes only full release tags (6.2.0), underscore release tags (v6_2_0), branch builds, main and latest",
  "nocodb/nocodb": "NocoDB publishes only full release tags and latest",
  "libretranslate/libretranslate": "LibreTranslate publishes only full release tags (v1.11.0), each also as -cuda, plus latest",
  "lizheming/waline": "Waline publishes only full release tags (1.44.1), each also -alpine, plus alpine and latest",
  "ghcr.io/docling-project/docling-serve-cpu": "The Docling project publishes Docling Serve only as full release tags (v1.43.0), plus main, latest and a tag per digest",
  "heartexlabs/label-studio": "HumanSignal publishes Label Studio only as full release tags (1.23.2), plus a tag per commit and branch, develop and latest",
  "samanhappy/mcphub": "MCPHub publishes only full release tags such as 1.3.15, each also as -full, plus latest and edge",
  "nfrastack/freescout": "Nfrastack publishes only full release tags such as 2.2.29, each also per PHP and Alpine version, and latest",
  "baserow/baserow": "Baserow publishes only full release tags, latest and develop-latest",
  "appsmith/appsmith-ce": "Appsmith publishes only full release tags since v2.4, plus release, nightly, latest and a tag per commit",
  "joplin/server": "Joplin publishes only full release tags (3.7.6) for its stable server, plus betas and latest",
  "ghcr.io/linkwarden/linkwarden": "Linkwarden publishes only full release tags and latest",
  "ghcr.io/karakeep-app/karakeep": "Karakeep publishes only full release tags, release and latest",
  "ghcr.io/karakeep-app/karakeep-chrome": "Karakeep's Chrome image publishes only full Chrome versions with a build revision (-r1, -r2), release and latest",
  "milvusdb/milvus": "Milvus publishes only full release tags such as v3.0.8, plus dated branch builds and latest",
  "blinkospace/blinko": "Blinko publishes only full release tags (1.8.9), betas, release candidates, main, stable, latest and a tag per commit",
  "ghcr.io/diced/zipline": "Zipline publishes only full release tags (4.8.4) and latest; v4 and trunk are builds of unreleased branch commits",
  "umputun/remark42": "Remark42 publishes only full release tags (v1.19.0), master and latest",
  "miniflux/miniflux": "Miniflux publishes only full release tags, each also distroless, plus nightly and latest",
  "dgtlmoon/sockpuppetbrowser": "Sockpuppetbrowser, changedetection.io's Chrome service, publishes only full release tags such as 0.0.5, plus latest",
  "ghcr.io/plankanban/planka": "PLANKA publishes only full release tags, release candidates, nightly and latest",
  "ghcr.io/rybbit-io/rybbit-backend": "Rybbit publishes only full release tags (v2.10.0), edge, latest and a tag per commit",
  "ghcr.io/rybbit-io/rybbit-client": "Rybbit publishes only full release tags (v2.10.0), edge, latest and a tag per commit",
  "chocobozzz/peertube": "PeerTube publishes only full release tags, production and develop",
  "daveearley/hi.events-all-in-one": "Hi.Events publishes only full release tags, alphas, betas, release candidates, main and latest",
  "devlikeapro/waha": "WAHA publishes only full release tags per engine and architecture (gows-2026.11.1, gows-arm-2026.11.1), the bare engine names, dev builds and latest",
  "crocodilestick/calibre-web-automated": "Calibre-Web Automated publishes only full release tags (v4.0.8), dev builds, latest and a tag per branch",
  "deluan/navidrome": "Navidrome publishes only full release tags, develop and latest",
  "jvmilazz0/kavita": "Kavita publishes only full release tags (0.9.2.0), a nightly per build, nightly and latest",
  "vaultwarden/server": "Vaultwarden publishes no major or minor tags",
  "onerahmet/openai-whisper-asr-webservice": "Whisper ASR Webservice publishes only full release tags (v2.0.1), each also as -gpu and per architecture, plus debug builds and latest",
  "twinproduction/gatus": "Gatus publishes only full release tags, stable, experimental and latest",
  "ghcr.io/zitadel/zitadel": "ZITADEL publishes only full release tags (v4.22.1), release candidates, per-architecture builds and latest",
  "corentinth/it-tools": "IT-Tools publishes only date-and-commit release tags (2024.10.22-7ca5933), nightly and latest",
  "hasura/graphql-engine": "Hasura publishes only full release tags such as v2.51.10-ce, each also per base image (ubuntu, ubi) and with CLI migrations, and latest",
  "glanceapp/glance": "Glance publishes only full release tags, each also per architecture, and latest",
  "tooljet/tooljet-ce": "ToolJet publishes only full release tags such as v4.0.15-lts, betas, ce-latest and ce-lts-latest",
  "postgrest/postgrest": "PostgREST publishes only full release tags (v12.2.12) and latest; ToolJet runs 12.2",
  "triliumnext/trilium": "TriliumNext publishes only full release tags (v0.108.1), release candidates, main, stable and latest",
  "ollama/ollama": "Ollama publishes no major or minor tags",
  "localai/localai": "LocalAI publishes only full release tags (v5.2.0), each also per GPU build, plus master and latest",
  "ghcr.io/sillytavern/sillytavern": "SillyTavern publishes only full release tags (1.19.1), release, staging and latest",
  "public.ecr.aws/skyvern/skyvern": "Skyvern publishes only full release tags (v1.0.58), a tag per commit, dated main builds and latest",
  "public.ecr.aws/skyvern/skyvern-ui": "Skyvern publishes its UI only as full release tags (v1.0.58), a tag per commit, dated main builds and latest, and asks for the same release as the API",
  "rustfs/rustfs": "RustFS publishes only full release tags (1.0.7), previews and release candidates, each also -glibc, and latest",
  "clusterzx/paperless-ai": "Paperless-AI publishes only full release tags (4.11.0), each also -cpu and -cuda, nightly and latest",
  "openobserve/openobserve": "OpenObserve publishes only full release tags (v1.2.0), each also per architecture, simd and debug, release candidates and latest",
  "signoz/signoz-community": "SigNoz publishes only full release tags (v0.156.0), each also per architecture, and latest",
  "signoz/signoz-otel-collector": "SigNoz publishes only full collector release tags (v0.144.20), release candidates and latest",
  "langflowai/langflow": "Langflow publishes only full release tags, dev builds and latest",
  "ghcr.io/activepieces/activepieces": "Activepieces publishes only full release tags, hotfixes and latest",
  "yidadaa/chatgpt-next-web": "NextChat publishes only full release tags such as v2.16.1, and latest",
  "decolua/9router": "9Router publishes only full release tags such as 0.6.3, several a week, and latest",
  "ghcr.io/berriai/litellm": "LiteLLM publishes only full release tags, branch builds and latest",
  "ghcr.io/simstudioai/simstudio": "Sim publishes only full release tags (v0.9.83), a tag per commit and latest, and asks for the app, realtime and migrations on the same release",
  "ghcr.io/simstudioai/realtime": "Sim publishes only full release tags (v0.9.83), a tag per commit and latest, on the same release as its app",
  "ghcr.io/simstudioai/cron": "Sim publishes only full release tags (v0.9.83) and latest for its scheduler",
  "ghcr.io/convex/convex-backend": "Convex publishes only latest and a tag per git commit, and asks for the backend and dashboard on the same commit",
  "ghcr.io/convex/convex-dashboard": "Convex publishes only latest and a tag per git commit, and asks for the backend and dashboard on the same commit",
  "lobehub/lobehub": "LobeHub publishes only full release tags, canary and nightly builds, a tag per pull request and latest",
  "ghcr.io/khoj-ai/khoj": "Khoj publishes only full release tags, its 2.0 releases as 2.0.0-beta.N, and latest, which still points at 1.42.10 from July 2025",
  "ghcr.io/zulip/zulip-server": "Zulip publishes only full release tags such as 13.5-0 (Zulip release and image revision), latest and main",
  "chatwoot/chatwoot": "Chatwoot publishes only full release tags, -ce builds, develop and latest",
  "nousresearch/hermes-agent": "Nous Research publishes only full release tags, canary and main builds, stable and latest",
  "ghcr.io/openclaw/openclaw": "OpenClaw publishes only date-versioned release tags (2026.12.7), betas, main and latest",
  "passbolt/passbolt": "Passbolt publishes only full release tags with a package revision per edition (5.19.0-1-ce-non-root), and latest-ce, latest-ce-non-root and latest-ce-openshift",
  "supabase/postgres": "Supabase publishes only full builds such as 17.6.1.136",
  "supabase/gotrue": "Supabase publishes only full release tags and release candidates",
  "stirlingtools/stirling-pdf": "Stirling publishes only full release tags, latest and alpha",
  "hoppscotch/hoppscotch": "Hoppscotch publishes only full date-versioned release tags (2026.11.1) and latest",
  "supabase/realtime": "Supabase publishes only full release tags and latest",
  "supabase/storage-api": "Supabase publishes only full release tags and latest",
  "supabase/postgres-meta": "Supabase publishes only full release tags and canary builds",
  "discourse/discourse": "Discourse publishes full release tags (2026.7.7), monthly -latest builds and latest; its esr and stable tags stopped updating before 2026.7",
  "gitlab/gitlab-ce": "GitLab publishes only full release tags such as 19.6.3-ce.0, plus latest, rc and nightly",
  "supabase/edge-runtime": "Supabase publishes only full release tags",
  "authzed/spicedb": "AuthZed publishes only full release tags such as v1.57.1, debug builds and latest",
  "ghcr.io/formbricks/cube": "Formbricks publishes its Cube build only as full tags such as 1.8.35-2, and pins one per Formbricks release",
  "supabase/supavisor": "Supabase publishes only full release tags",
  "ghcr.io/getsentry/sentry": "Sentry publishes only full release tags, and its components must run the same release",
  "apache/superset": "Apache Superset publishes only full release tags, each also as -dev (with database drivers), -lean and per Python version, and latest",
  "redash/redash": "Redash publishes only full release tags (26.9.0), preview and latest",
  "budibase/apps": "Budibase publishes only full release tags, stable and latest, and its apps, worker and proxy must run the same release",
  "budibase/worker": "Budibase publishes only full release tags, stable and latest, and its apps, worker and proxy must run the same release",
  "budibase/proxy": "Budibase publishes only full release tags, stable and latest, and its apps, worker and proxy must run the same release",
  "budibase/database": "Budibase publishes its CouchDB build only as full release tags and latest",
  "ghcr.io/getsentry/snuba": "Sentry publishes only full release tags, and its components must run the same release",
  "ghcr.io/getsentry/relay": "Sentry publishes only full release tags, and its components must run the same release",
  "ghcr.io/getsentry/symbolicator": "Sentry publishes only full release tags, and its components must run the same release",
  "ghcr.io/getsentry/taskbroker": "Sentry publishes only full release tags, and its components must run the same release",
  "ghcr.io/getsentry/vroom": "Sentry publishes only full release tags, and its components must run the same release",
  "ghcr.io/getsentry/uptime-checker": "Sentry publishes only full release tags, and its components must run the same release",
  "ghcr.io/getsentry/launchpad": "Sentry publishes only full release tags, and its components must run the same release",
  "ghcr.io/gitroomhq/postiz-app": "Postiz publishes only full release tags, per-architecture builds and latest",
  "ghcr.io/element-hq/synapse": "Element publishes Synapse only as full release tags, release candidates, develop and latest",
  "ghcr.io/element-hq/element-web": "Element publishes Element Web only as full release tags, release candidates, develop and latest",
  "ghcr.io/browserless/chromium": "Browserless publishes only full release tags such as v2.66.0, betas and latest",
  "chromadb/chroma": "Chroma publishes only full release tags, dev builds and latest",
  "ghcr.io/mealie-recipes/mealie": "Mealie publishes only full release tags such as v3.33.0, nightly and latest",
  "actualbudget/actual-server": "Actual publishes only monthly full release tags such as 26.12.0, edge, nightly and latest",
  "rocketchat/rocket.chat": "Rocket.Chat publishes only full release tags, release candidates, FIPS builds and latest",
  "supabase/studio": "Supabase publishes Studio only as dated builds such as 2026.11.30-sha-2135b29, and latest",
  "searxng/searxng": "SearXNG publishes only dated builds such as 2026.12.6-410179429, and latest",
  "langgenius/dify-api": "Dify publishes only full release tags, hotfix and branch builds, commit shas and main",
  "langgenius/dify-web": "Dify publishes only full release tags, hotfix and branch builds, commit shas and main",
  "langgenius/dify-sandbox": "Dify publishes only full release tags, per-architecture builds, commit shas and main",
  "langgenius/dify-plugin-daemon": "Dify publishes only full release tags per runtime (0.6.18-local), commit shas, main and latest",
  "ghcr.io/firecrawl/playwright-service": "Firecrawl publishes the Playwright service only as commit builds such as sha-8b950c45c8ca, and latest",
  "infisical/infisical": "Infisical publishes only full release tags such as v0.167.23, commit builds and latest",
  "listmonk/listmonk": "listmonk publishes only full release tags such as v6.2.0, betas, nightly builds and latest",
  "apache/tika": "Apache publishes only full release tags such as 3.4.0.0, snapshots and latest",
  "librechat/librechat": "LibreChat publishes only full release tags such as v0.8.9, release candidates and latest",
  "ghcr.io/danny-avila/librechat-rag-api-dev-lite": "LibreChat publishes the RAG API only as full release tags such as v0.9.2, commit builds and latest",
  "calcom/cal.com": "Cal.com publishes only full release tags such as v6.2.0, -arm builds and latest",
  "docuseal/docuseal": "DocuSeal publishes only full release tags such as 3.4.3, and latest",
  "documenso/documenso": "Documenso publishes only full release tags such as v2.23.1, a tag per commit, and latest",
  "excalidraw/excalidraw-room": "Excalidraw publishes the collaboration server only as commit builds such as sha-03ff435, and latest",
  "ghcr.io/toeverything/affine": "AFFiNE publishes only full release tags such as 0.27.4, stable, beta and canary",
  "makeplane/plane-proxy": "Plane publishes only full release tags such as v1.5.2, release candidates, stable and latest",
  "makeplane/plane-frontend": "Plane publishes only full release tags such as v1.5.2, release candidates, stable and latest",
  "makeplane/plane-space": "Plane publishes only full release tags such as v1.5.2, release candidates, stable and latest",
  "makeplane/plane-admin": "Plane publishes only full release tags such as v1.5.2, release candidates, stable and latest",
  "makeplane/plane-live": "Plane publishes only full release tags such as v1.5.2, release candidates, stable and latest",
  "makeplane/plane-backend": "Plane publishes only full release tags such as v1.5.2, release candidates, stable and latest",
  "goharbor/harbor-core": "Harbor publishes only full release tags such as v2.16.0, release candidates and dev builds, and its components must run the same release",
  "goharbor/harbor-portal": "Harbor publishes only full release tags such as v2.16.0, release candidates and dev builds, and its components must run the same release",
  "goharbor/harbor-jobservice": "Harbor publishes only full release tags such as v2.16.0, release candidates and dev builds, and its components must run the same release",
  "goharbor/registry-photon": "Harbor publishes only full release tags such as v2.16.0, release candidates and dev builds, and its components must run the same release",
  "goharbor/harbor-registryctl": "Harbor publishes only full release tags such as v2.16.0, release candidates and dev builds, and its components must run the same release",
  "sonarqube": "SonarSource tags Community Build only by full build such as 26.12.0.136340-community, plus the moving community and latest tags",
  "jenkins/jenkins": "Jenkins publishes LTS releases only as full tags such as 2.580.3, plus the moving lts tag",
  "temporalio/ui": "Temporal publishes only full release tags and latest for its UI",
  "appflowyinc/appflowy_cloud": "AppFlowy publishes only full release tags such as 0.23.0, test builds and latest, and ships its server images as a tested set",
  "appflowyinc/appflowy_worker": "AppFlowy publishes only full release tags such as 0.23.0, test builds and latest, and ships its server images as a tested set",
  "appflowyinc/appflowy_search": "AppFlowy publishes only full release tags such as 0.23.0, test builds and latest, and ships its server images as a tested set",
  "appflowyinc/gotrue": "AppFlowy publishes only full release tags such as 0.23.0, test builds and latest, and ships its server images as a tested set",
  "appflowyinc/admin_frontend": "AppFlowy publishes only full release tags such as 0.23.0, test builds and latest, and ships its server images as a tested set",
  "appflowyinc/appflowy_web": "AppFlowy publishes only full release tags such as 0.23.0, test builds and latest, and ships its server images as a tested set",
  "itzcrazykns1337/vane": "Vane publishes only full release tags (v1.12.2), each also as slim- and full- builds, plus main and latest",
  "infiniflow/ragflow": "InfiniFlow publishes only full release tags such as v1.1.0, nightly and latest",
  "semitechnologies/weaviate": "Weaviate publishes only full release tags such as 1.41.3, plus per-commit, preview and stable-v1.x builds",
  "ghcr.io/advplyr/audiobookshelf": "Audiobookshelf publishes only full release tags such as 2.39.0, edge, latest and a v3 development build",
  "photoprism/photoprism": "PhotoPrism publishes only dated release tags such as 261029, each also -ce, -legacy and -cuda, plus preview builds and latest",
  "ghcr.io/dragonflydb/dragonfly": "Dragonfly publishes only full release tags such as v2.2.1, per-architecture Ubuntu builds and latest",
  elasticsearch: "Elastic publishes only full release tags on Docker Hub and its own registry",
  "ghcr.io/teableio/teable-community": "Teable publishes only timestamped release builds such as release.2026-12-17T03-36-36Z.1742, alpha builds, develop and latest",
  "lightdash/lightdash": "Lightdash publishes only full release tags such as 3.553.9, several a day, and latest",
  "ghcr.io/huginn/huginn-single-process": "Huginn publishes only dated release tags such as v2026.11.30, a tag per commit, master and latest",
};
/**
 * Publishers whose only current build is a rolling tag: `latest`, or the tag named after the image as `name:tag`.
 * Each runs an app that keeps no data in a format a new release can't read.
 */
const onlyLatest: Record<string, string> = {
  "quay.io/jupyter/scipy-notebook:python-3.14": "Jupyter Docker Stacks publish no JupyterLab major or minor tags, only full ones (lab-4.7.0), dated and per-commit builds, latest and a python-X.Y tag for its default Python, rebuilt weekly with the newest JupyterLab until the default moves on (bump the template then). Notebooks are .ipynb files every JupyterLab reads",
  "excalidraw/excalidraw": "Excalidraw publishes only latest, built from its release branch; its last sha- tag is from 2021. The app is a static page that keeps drawings in the browser",
  "diygod/rsshub:chromium-bundled": "RSSHub publishes only rolling latest and chromium-bundled builds from master, plus a frozen date and commit tag for each; it fixes broken routes almost daily. It keeps no data, only a Redis cache",
  "ghcr.io/khoj-ai/terrarium": "Khoj publishes its Terrarium code sandbox only as latest. It runs each piece of code in a fresh Pyodide sandbox and keeps nothing",
  "yanwk/comfyui-boot:cpu": "Comfy Org publishes no image; this CPU build is tagged only cpu and dated weekly rebuilds (cpu-20261215). It copies ComfyUI onto its volume once, so a new build changes only the image's Python and packages, never the data on the volume",
};
/**
 * Images that can run no health check: no shell, no client and no HTTP endpoint. A `*` in the tag stands for the track.
 * A service on one of these sets `healthcheck: "none"`; any other service without a check fails rule 4.
 */
const noHealthcheck: Record<string, string> = {
  "appwrite/appwrite:*-worker-mails": "Appwrite's mail worker is one static binary on distroless, with no shell, no other binary and no listening port",
};
/** Data stores other services connect to, which Ployz lists under Databases instead of Templates (rule 17). */
const databases: Record<string, string> = {
  postgres: "apps connect with DATABASE_URL",
  mysql: "apps connect with DATABASE_URL",
  mariadb: "a MySQL-compatible store apps connect with a mysql:// URL",
  mssql: "apps connect with MSSQL_CONNECTION_STRING",
  mongodb: "apps connect with MONGO_URL",
  redis: "apps connect with REDIS_URL",
  valkey: "a Redis-compatible store apps connect with REDIS_URL",
  dragonfly: "a Redis-compatible store apps connect with REDIS_URL",
  clickhouse: "a columnar store apps write to; its SQL console is incidental",
  qdrant: "a vector store apps connect to with an API key; its web dashboard is incidental",
  weaviate: "a vector store apps connect to with an API key",
  milvus: "a vector store apps connect to with a user and password",
  chroma: "a vector store apps connect to with a token",
  opensearch: "a search and analytics store apps index into; OpenSearch Dashboards is incidental",
  neo4j: "a graph store apps connect to over Bolt; Neo4j Browser is incidental",
  couchdb: "a document store apps and PouchDB connect to over HTTP; Fauxton is incidental",
  surrealdb: "a multi-model store apps connect to over WebSocket or HTTP with a user and password",
  influxdb: "a time-series store apps and Telegraf write to over HTTP with a token; Explorer is incidental",
  typesense: "a search store apps index into and query with an API key",
  meilisearch: "a search store apps index into and query with an API key",
};
const fullVersion = /^(?:(?:slim-|gows-)?v?\d+(?:\.\d+){2,3}(?:-ce(?:\.\d+)?|-\d+-ce-non-root|-local|-community|-dev|-lts|-beta(?:\.\d+)?|-self-hosted|-sql|-r?\d+)?|(?:\d{4}\.\d{2}\.\d{2}-)?sha-[0-9a-f]+|\d{4}\.\d{1,2}\.\d{1,2}-[0-9a-f]+|[0-9a-f]{40}|release\.\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z\.\d+)$/;
const credentialName = /PASSWORD|PASSWD|SECRET|TOKEN|(?:^|_)(?:PASS|KEY)(?:_|$)/i;
/** On/off switches and identifiers whose names look like a credential's. */
const notCredential = /_(?:DISABLED|ENABLED|LENGTH)$|^AUTHZED_SYSTEM_KEY$|^LLM_KEY$/i;
const adminPasswordName = /ADMIN.*PASS/i;
const generated = /^\s*\$\{\{\s*secret\s*\(/;
const traceMark = new RegExp(`${generatedMark}(\\d+)${generatedMark}`, "g");
const internalHost = /(?:^|\/\/|@|[\s"'=,])([a-z0-9-]+\.internal)(?=[:/?#\s"']|$)/i;
/** Every build of each helper's service a template may run: one per line in src/tracks.ts for a data store. */
const helpers: Record<string, (key: string) => Bundle<string>[]> = {
  postgres: (key) =>
    tracks.postgres.lines.flatMap((line) => [false, true].map((vectorchord) => postgres(key, { version: line.version, vectorchord }))),
  redis: (key) => tracks.redis.lines.map((line) => redis(key, { version: line.version })),
  valkey: (key) => tracks.valkey.lines.map((line) => valkey(key, { version: line.version })),
  mysql: (key) => tracks.mysql.lines.map((line) => mysql(key, { version: line.version })),
  mariadb: (key) => tracks.mariadb.lines.map((line) => mariadb(key, { version: line.version })),
  mssql: (key) => tracks.mssql.lines.map((line) => mssql(key, { version: line.version })),
  mongodb: (key) => tracks.mongodb.lines.flatMap((line) => [false, true].map((replicaSet) => mongodb(key, { version: line.version, replicaSet }))),
  dragonfly: (key) => [dragonfly(key)],
  memcached: (key) => [memcached(key)],
  clickhouse: (key) => tracks.clickhouse.lines.map((line) => clickhouse(key, { version: line.version })),
  kafka: (key) => [kafka(key)],
  rabbitmq: (key) => [rabbitmq(key)],
  seaweedfs: (key) => [seaweedfs(key)],
  rustfs: (key) => [rustfs(key)],
  meilisearch: (key) => [meilisearch(key)],
  qdrant: (key) => [qdrant(key)],
  typesense: (key) => [typesense(key)],
  ollama: (key) => [ollama(key)],
  opensearch: (key) => [opensearch(key)],
  elasticsearch: (key) => [elasticsearch(key)],
  nats: (key) => [nats(key)],
  weaviate: (key) => [weaviate(key)],
  surrealdb: (key) => [surrealdb(key), surrealdb(key, { version: "v2" })],
  temporal: (key) => {
    const built = temporal(key, { db: postgres() });
    return [built, { ...built, service: built.setup }];
  },
};
const engines = Object.entries(tracks) as [EngineId, Engine][];
const today = new Date().toISOString().slice(0, 10);
const helperImages: Record<string, string> = {
  postgres: "postgres",
  "ghcr.io/railwayapp-templates/postgres-ssl": "postgres",
  "ghcr.io/immich-app/postgres": "postgres",
  redis: "redis",
  valkey: "valkey",
  mysql: "mysql",
  mariadb: "mariadb",
  "mcr.microsoft.com/mssql/server": "mssql",
  mongo: "mongodb",
  "ghcr.io/dragonflydb/dragonfly": "dragonfly",
  memcached: "memcached",
  "clickhouse/clickhouse-server": "clickhouse",
  "apache/kafka": "kafka",
  rabbitmq: "rabbitmq",
  "chrislusf/seaweedfs": "seaweedfs",
  "rustfs/rustfs": "rustfs",
  "getmeili/meilisearch": "meilisearch",
  "qdrant/qdrant": "qdrant",
  "typesense/typesense": "typesense",
  "ollama/ollama": "ollama",
  "opensearchproject/opensearch": "opensearch",
  elasticsearch: "elasticsearch",
  nats: "nats",
  "semitechnologies/weaviate": "weaviate",
  "surrealdb/surrealdb": "surrealdb",
  "temporalio/server": "temporal",
  "temporalio/admin-tools": "temporal",
};
/** A single netcat `-z` probe or `/dev/tcp` open, with nothing after it that asks the app anything. */
function portOnly(command: string): boolean {
  const inner = command.replace(/^\s*(?:\S*\/)?(?:sh|bash|ash|dash)\s+-[a-z]*c[a-z]*\s+(['"])(.*)\1\s*$/s, "$2").trim();
  if (/&&|\|\||[|;]/.test(inner)) {
    return false;
  }
  return /^(?:\S*\/)?(?:nc|netcat)\s(?:.*\s)?-[a-z]*z/i.test(inner) || /[<>]\s*\/dev\/tcp\//.test(inner);
}
const shellSyntax = /\$|[&|;<>`]/;
const viaShell = /^\s*(?:\S*\/)?(?:sh|bash|ash|dash)\s+-[a-z]*c[a-z]*\s/;
/** Templates that run a helper's image by hand because they are that block's own standalone template, with why. */
const ownsHelperImage: Record<string, string> = {
  rustfs: "the standalone RustFS template serves the RustFS console and uses the admin keys the person picks, while rustfs() turns the console off and generates its keys",
};
const helperFor = (image: string) => helperImages[imageName(image).replace(/^(?:docker\.io\/)?(?:library\/)?/, "")] ?? null;

function imageName(image: string): string {
  const name = image.split("@")[0]!;
  const colon = name.lastIndexOf(":");
  return colon > name.lastIndexOf("/") ? name.slice(0, colon) : name;
}

function globImage(pattern: string): RegExp {
  return new RegExp(`^${pattern.split("*").map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^:/@]+")}$`);
}

function tag(image: string): string | null {
  const name = image.split("@")[0]!;
  const colon = name.lastIndexOf(":");
  return colon > name.lastIndexOf("/") ? name.slice(colon + 1) : null;
}

function imageVariants(spec: TemplateSpec, image: string): string[] {
  let variants = [image];
  for (const match of image.matchAll(/\$\{\{\s*inputs\.([A-Za-z0-9_]+)\s*\}\}/g)) {
    const options = spec.inputs?.find((input) => input.key === match[1])?.options ?? [];
    variants = variants.flatMap((variant) => options.map((option) => variant.replace(match[0], option)));
  }
  return variants;
}

function namesSiblingHost(value: string, keys: readonly string[], envName: string): string | null {
  for (const key of keys) {
    if (new RegExp(`(?:(?<!\\bapp:)//|@|^)${key}(?=:\\d|:$|[/?]|$)`).test(value) && (value !== key || /HOST$/i.test(envName))) {
      return key;
    }
  }
  return null;
}

/** The helper's build that runs this service, or null when the service runs the helper's image by hand. */
function helperBuild(service: TemplateService, helper: string): Bundle<string> | null {
  const shape = (s: TemplateService) => JSON.stringify([s.source, s.healthcheck, s.template?.id]);
  return helpers[helper]!(service.key).find((built) => shape(built.service) === shape(service)) ?? null;
}

/** The files a helper mounts on its service that the spec leaves out, such as a template that forgets `db.configs`. */
function droppedHelperFiles(spec: TemplateSpec, service: TemplateService, helper: string): string[] {
  const mounted = new Set(
    (spec.configs ?? []).flatMap((c) => c.mounts.filter((m) => m.service === service.key).flatMap((m) => c.files.map((f) => `${m.path}/${f.name}`))),
  );
  const built = helperBuild(service, helper);
  return (built?.configs ?? [])
    .flatMap((c) => c.mounts.filter((m) => m.service === built!.service.key).flatMap((m) => c.files.map((f) => `${m.path}/${f.name}`)))
    .filter((path) => !mounted.has(path));
}

/** Rule 5: each data store offers only lines upstream still fixes, and defaults to the one it fixes longest. */
function checkTracks(): string[] {
  const found: string[] = [];
  for (const [id, engine] of engines) {
    const ids = new Set<string>();
    for (const line of engine.lines) {
      if (ids.has(line.version)) {
        found.push(`rule 5: ${id} lists line ${line.version} twice`);
      }
      ids.add(line.version);
      if (!/^\d+(?:\.\d+)?$/.test(line.version)) {
        found.push(`rule 5: ${id} line ${line.version} isn't a major or minor track`);
      }
      const date = new Date(`${line.endOfSupport}T00:00:00Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== line.endOfSupport) {
        found.push(`rule 5: ${id} ${line.version} endOfSupport must be a YYYY-MM-DD date; got "${line.endOfSupport}"`);
      } else if (line.endOfSupport < today) {
        found.push(`rule 5: ${id} ${line.version} reached its upstream end of support on ${line.endOfSupport}; remove it from src/tracks.ts`);
      }
    }
    const longest = engine.lines.reduce((best, line) => (line.endOfSupport > best.endOfSupport ? line : best));
    if (longest !== engine.lines[0]) {
      found.push(`rule 5: ${id} defaults to ${engine.lines[0].version}, but upstream supports ${longest.version} longer; list it first`);
    }
  }
  return found;
}

/** Rule 5: an image of an engine in src/tracks.ts runs one of its lines. */
function untrackedLine(image: string): string | null {
  const engine = engines.find(([, each]) => each.image === imageName(image));
  if (engine === undefined || engine[1].lines.some((line) => lineTag(line, engine[1].tagSuffix) === tag(image))) {
    return null;
  }
  return `rule 5: image ${image} isn't a line of ${engine[0]} in src/tracks.ts`;
}

/** Rule 5: a data-store template offers exactly its engine's lines, the default first. */
function checkTrackVariants(id: EngineId, exported: TemplateSpec | TemplateVariants): string[] {
  const engine: Engine = tracks[id];
  const want = engine.lines.map((line) => variantId(line.version)).join(", ");
  const have = "variants" in exported ? exported.variants.map((variant) => variant.id).join(", ") : "";
  if (have !== want || !("variants" in exported)) {
    return [`rule 5: variants must be the lines in src/tracks.ts (${want}); use trackVariants("${id}", …)`];
  }
  return exported.variants.flatMap((variant, i) => {
    const image = `${engine.image}:${lineTag(engine.lines[i]!, engine.tagSuffix)}`;
    const runs = variant.spec.services.some((service) => service.source.kind === "image" && service.source.image === image);
    return runs ? [] : [`rule 5: variant ${variant.id} doesn't run ${image}`];
  });
}

/**
 * The name each service, volume and config gets when Ployz installs `spec` into an empty environment, as `assign_names`
 * in ployz-store's template.rs names them at the commit in package.json.
 */
function installedNames(spec: TemplateSpec): [member: string, key: string, name: string][] {
  const id = spec.id ?? spec.services[0]!.key;
  const single = spec.services.length === 1;
  const primary = spec.services.some((service) => service.key === spec.id) ? id : spec.services[0]!.key;
  const strip = (key: string) => (key.startsWith(`${primary}-`) ? key.slice(primary.length + 1) : key);
  return [
    ...spec.services.map((service): [string, string, string] => ["service", service.key, single || service.key === primary ? id : `${id}-${service.key}`]),
    ...(spec.volumes ?? []).map((volume): [string, string, string] => [
      "volume",
      volume.key,
      `${id}-${single ? (volume.key === `${spec.services[0]!.key}-data` ? "data" : volume.key) : strip(volume.key)}`,
    ]),
    ...(spec.configs ?? []).map((config): [string, string, string] => ["config", config.key, `${id}-${single ? config.key : strip(config.key)}`]),
  ];
}

function check(spec: TemplateSpec, meta: TemplateMeta, readme: string): string[] {
  const found: string[] = [];
  const keys = spec.services.map((service) => service.key);

  if (meta.verified === undefined) {
    found.push("rule 1: meta.verified is missing; deploy the template and set the day you checked it");
  }
  if (meta.measured !== undefined && meta.verified !== undefined && meta.measured.at < meta.verified) {
    found.push(`rule 1: meta.measured.at ${meta.measured.at} is older than meta.verified ${meta.verified}; measure the verified build again`);
  }

  for (const [member, key, name] of installedNames(spec)) {
    if (`${name}-`.startsWith(`${spec.id}-${spec.id}-`)) {
      found.push(`rule 18: ${member} ${key} installs as ${name}, which repeats the template id; drop the id from the key`);
    }
  }

  for (const service of spec.services) {
    const images = service.source.kind === "image" ? imageVariants(spec, service.source.image) : [];
    for (const image of images) {
      const imageTag = tag(image);
      const pinnedFull = imageTag !== null && fullVersion.test(imageTag) && imageName(image) in onlyFullVersions;
      const onlyBuild = (imageTag === "latest" && imageName(image) in onlyLatest) || image in onlyLatest;
      if (image.includes("@") || imageTag === null || !(imageTrack.test(imageTag) || pinnedFull || onlyBuild)) {
        found.push(`rule 5: image ${image} on ${service.key} isn't a major or minor track`);
      }
      const untracked = untrackedLine(image);
      if (untracked !== null) {
        found.push(`${untracked} (service ${service.key})`);
      }
      const helper = helperFor(image);
      if (helper !== null && !(spec.id === helper && spec.id in ownsHelperImage) && helperBuild(service, helper) === null) {
        found.push(`rule 11: service ${service.key} runs ${image} by hand; use ${helper}() from src/helpers.ts`);
      }
      for (const missing of helper === null ? [] : droppedHelperFiles(spec, service, helper)) {
        found.push(`rule 11: ${helper}() mounts ${missing} on ${service.key}; add its configs to the template`);
      }
    }
    const check = service.healthcheck;
    if (check === undefined && !images.some((image) => Object.keys(noHealthcheck).some((pattern) => globImage(pattern).test(image)))) {
      found.push(`rule 4: ${service.key} has no health check; add the app's own, or list its image in noHealthcheck with why`);
    }
    if (check !== undefined && "command" in check && portOnly([check.command].flat().join(" "))) {
      found.push(`rule 4: the health check on ${service.key} only tests that a port opens; use the app's own check`);
    }
    if (typeof service.startCommand === "string" && !viaShell.test(service.startCommand) && shellSyntax.test(service.startCommand)) {
      found.push(`rule 13: the start command on ${service.key} needs a shell; wrap it in sh -c '…'`);
    }
    for (const [name, entry] of Object.entries(service.env)) {
      const value = entry.value;
      if (adminPasswordName.test(name) && generated.test(value)) {
        found.push(`rule 2: env ${name} on ${service.key} generates an admin password the user can't read`);
      }
      if (credentialName.test(name) && !notCredential.test(name) && !/_(?:FILE|PATH)$/i.test(name) && !value.includes("${{") && !/^(?:true|false)$/.test(value)) {
        found.push(`rule 7: env ${name} on ${service.key} is a literal credential`);
      }
      const literal = value.replace(/\$\{\{[^}]*\}\}/g, "\0");
      const internal = literal.match(internalHost);
      if (internal) {
        found.push(`rule 8: env ${name} on ${service.key} hard-codes ${internal[1]}`);
      }
      const sibling = namesSiblingHost(literal, keys, name);
      if (sibling !== null) {
        found.push(`rule 8: env ${name} on ${service.key} hard-codes host ${sibling}`);
      }
    }
  }

  const used = new Set<TemplateFeature>();
  for (const service of spec.services) {
    if (service.public?.login !== undefined) used.add("login");
    if (service.source.kind === "repository") used.add("repository");
    if ((service.domains ?? []).length > 0) used.add("domains");
    if (service.cpuLimit !== undefined || service.memLimit !== undefined) used.add("limits");
    if (Object.values(service.env ?? {}).some((entry) => /^\$\{\{\s*uuid\(\s*\)\s*\}\}$/.test(entry.value.trim()))) used.add("uuid");
    if (service.healthcheck !== undefined && "path" in service.healthcheck && service.healthcheck.port !== undefined) used.add("healthcheck_port");
    if ((service.healthcheck?.timeoutSeconds ?? 0) > 300) used.add("long_healthcheck");
  }
  const requires = new Set(spec.requires ?? []);
  for (const feature of requires) {
    if (!used.has(feature)) {
      found.push(`rule 14: requires lists ${feature}, which no service uses`);
    }
  }
  for (const feature of used) {
    if (!requires.has(feature)) {
      found.push(`rule 14: a service uses ${feature}; add it to requires`);
    }
  }

  const steps = meta.firstSteps ?? [];
  if (spec.services.some((service) => service.public !== undefined || (service.domains ?? []).length > 0) && steps.length === 0) {
    found.push("rule 15: a public service needs meta.firstSteps");
  }
  if (requires.has("login") && !steps.some((step) => step.includes("**Continue with Ployz**"))) {
    found.push("rule 15: meta.firstSteps doesn't say where to choose **Continue with Ployz**");
  }

  const texts: [string, string][] = [
    ...(meta.firstSteps ?? []).map((step): [string, string] => ["meta.firstSteps", step]),
    ...(meta.faqs ?? []).map((faq): [string, string] => ["meta.faqs", `${faq.q}\n${faq.a}`]),
    ["README.md", readme],
  ];
  for (const [where, text] of texts) {
    for (const match of text.matchAll(cliCommands)) {
      found.push(`rule 3: ${where} uses \`${match[0].trim().replace(/\s+/g, " ")}\``);
    }
  }
  return found;
}

/**
 * What a member is, beyond its key: two variants that share a member agree on this, and differ only in its settings, so
 * moving an install between them adds and removes members but never renames, re-kinds or regenerates one.
 */
function members(spec: TemplateSpec): Map<string, string> {
  const found = new Map<string, string>();
  const generator = /^\s*\$\{\{\s*(?:secret|hex|base64|keypair)\s*\(.*\)\s*\}\}\s*$/;
  for (const service of spec.services) {
    const source = service.source.kind === "image" ? `image ${imageName(service.source.image)}` : `repository ${service.source.repository}`;
    found.set(`service ${service.key}`, source);
    for (const [name, entry] of Object.entries(service.env)) {
      found.set(`env ${name} on ${service.key}`, generator.test(entry.value) ? `generated ${entry.value.replace(/\s+/g, "")}` : "set");
    }
  }
  for (const volume of spec.volumes ?? []) {
    const mounts = volume.mounts.map((mount) => `${mount.service}:${mount.path}`).sort().join(", ");
    found.set(`volume ${volume.key}`, `${volume.sharedWrites ? "shared " : ""}mounted at ${mounts}`);
  }
  for (const config of spec.configs ?? []) {
    found.set(`config ${config.key}`, `files ${config.files.map((file) => file.name).sort().join(", ")}`);
  }
  for (const input of spec.inputs ?? []) {
    found.set(`input ${input.key}`, input.kind);
  }
  return found;
}

/** Rule 16: every pair of variants agrees on each member they share. */
function checkVariants(exported: TemplateVariants): string[] {
  const found: string[] = [];
  const all = exported.variants.map((variant) => ({ id: variant.id, members: members(variant.spec) }));
  all.forEach((one, i) => {
    for (const other of all.slice(i + 1)) {
      for (const [key, kind] of one.members) {
        const theirs = other.members.get(key);
        if (theirs !== undefined && theirs !== kind) {
          found.push(`rule 16: ${key} is ${kind} in ${one.id} but ${theirs} in ${other.id}`);
        }
      }
    }
  });
  return found;
}

/** Rule 17: a template is a database exactly when it's listed in `databases`, in every variant. */
function checkKind(id: string, specs: TemplateSpec[]): string[] {
  const listed = id in databases;
  if (specs.every((spec) => (spec.kind === "database") === listed)) {
    return [];
  }
  return [listed ? `rule 17: ${id} is in databases in scripts/standards.ts; set kind: "database"` : `rule 17: kind: "database" is only for a data store listed in databases in scripts/standards.ts`];
}

/** Rule 19: one generated value, by its traced call number, in more than one env var. */
function sharedGenerated(spec: TemplateSpec): string[] {
  const uses = new Map<string, string[]>();
  for (const service of spec.services) {
    for (const [name, entry] of Object.entries(service.env)) {
      for (const [, call] of entry.value.matchAll(traceMark)) {
        uses.set(call!, [...(uses.get(call!) ?? []), `env ${name} on ${service.key}`]);
      }
    }
  }
  return [...uses.values()]
    .filter((vars) => vars.length > 1)
    .map((vars) => `rule 19: ${vars.join(" and ")} share one generated value, which Ployz generates separately for each variable; generate it in one variable as { value, exported: true } and reference it from the others`);
}

/** Drops the call numbers traceGenerated() added, so every other rule sees the spec Ployz gets. */
function untrace<T>(value: T): T {
  if (typeof value === "string") {
    return value.replace(traceMark, "") as T;
  }
  if (Array.isArray(value)) {
    return value.map(untrace) as T;
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, untrace(inner)])) as T;
  }
  return value;
}

/** A violation every variant has, such as one in the shared meta or README, is named once; the rest name their variant. */
function variantViolations(exported: TemplateVariants, meta: TemplateMeta, readme: string): string[] {
  const each = exported.variants.map((variant) => ({ id: variant.id, found: check(variant.spec, meta, readme) }));
  const everywhere = each[0]!.found.filter((violation) => each.every((variant) => variant.found.includes(violation)));
  return [
    ...everywhere,
    ...each.flatMap((variant) => variant.found.filter((violation) => !everywhere.includes(violation)).map((violation) => `${variant.id}: ${violation}`)),
    ...checkVariants(exported),
  ];
}

const dirs = (await readdir(templatesDir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const errors: string[] = [];
const waiting: string[] = [];
const unused = [...pending];
for (const dirName of dirs) {
  const folder = join(templatesDir, dirName);
  traceGenerated(true);
  const mod = (await import(pathToFileURL(join(folder, "template.ts")).href)) as { default: TemplateSpec | TemplateVariants; meta?: TemplateMeta };
  traceGenerated(false);
  const readme = await readFile(join(folder, "README.md"), "utf8");
  const shared = new Set(("variants" in mod.default ? mod.default.variants.map((variant) => variant.spec) : [mod.default]).flatMap(sharedGenerated));
  const exported = untrace(mod.default);
  const violations = "variants" in exported ? variantViolations(exported, mod.meta ?? {}, readme) : check(exported, mod.meta ?? {}, readme);
  violations.push(...shared);
  if (dirName in tracks) {
    violations.push(...checkTrackVariants(dirName as EngineId, exported));
  }
  violations.push(...checkKind(dirName, "variants" in exported ? exported.variants.map((variant) => variant.spec) : [exported]));
  for (const violation of violations) {
    const key = `${dirName}: ${violation}`;
    const index = unused.findIndex(([entry]) => entry === key);
    if (index !== -1) {
      waiting.push(`${key} (${unused.splice(index, 1)[0]![1]})`);
    } else {
      errors.push(`templates/${key}. See STANDARDS.md.`);
    }
  }
}
for (const id of Object.keys(databases).filter((id) => !dirs.includes(id))) {
  errors.push(`scripts/standards.ts: databases lists ${id}, which has no template folder`);
}
for (const violation of checkTracks()) {
  errors.push(`src/tracks.ts: ${violation}. See STANDARDS.md.`);
}
for (const [key] of unused) {
  errors.push(`scripts/standards.ts: "${key}" is fixed; remove it from pending`);
}

if (waiting.length > 0) {
  console.log(`Pending standards fixes:\n  ${waiting.join("\n  ")}`);
}
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Checked ${dirs.length} templates against STANDARDS.md.`);
