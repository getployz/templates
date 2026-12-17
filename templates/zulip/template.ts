import { config, group, hex, input, inputRef, memcached, postgres, rabbitmq, redis, ref, seaweedfs, secret, service, template, uuid } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "zulip", user: "zulip", locale: "C.UTF-8" });
const cache = redis("redis");
const memc = memcached("memcached");
const mq = rabbitmq("rabbitmq", { user: "zulip" });
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "zulip-uploads,zulip-avatars", public: true, publicRead: ["zulip-avatars/*"] });

const manage = "/home/zulip/deployments/current/manage.py";

const createOrganization = `import os

from zerver.actions.create_realm import do_create_realm
from zerver.actions.create_user import do_create_user
from zerver.models import Realm, UserProfile

if not Realm.objects.filter(string_id="").exists():
    realm = do_create_realm(string_id="", name=os.environ["ZULIP_ORG_NAME"])
    do_create_user(
        os.environ["ZULIP_OWNER_EMAIL"],
        os.environ["ZULIP_OWNER_PASSWORD"],
        realm,
        os.environ["ZULIP_OWNER_NAME"],
        role=UserProfile.ROLE_REALM_OWNER,
        realm_creation=True,
        tos_version=UserProfile.TOS_VERSION_BEFORE_FIRST_LOGIN,
        acting_user=None,
    )
    print("Created the organization and its owner")
`;

const setup = [
  "set -e",
  `PGPASSWORD="$SECRETS_postgres_password" psql -h "$SETTING_REMOTE_POSTGRES_HOST" -p "$SETTING_REMOTE_POSTGRES_PORT" -U zulip -d zulip -c "CREATE SCHEMA IF NOT EXISTS zulip"`,
  "/sbin/entrypoint.sh app:init",
  `su zulip -c "${manage} shell" < /opt/ployz/create_organization.py`,
].join("\n");

const app = service("zulip", {
  image: "ghcr.io/zulip/zulip-server:13.5-0",
  template: { id: "zulip", version },
  preDeployCommand: setup,
  preDeployTimeout: 1200,
  healthcheck: { path: "/health", port: 80, timeoutSeconds: 600 },
  public: { port: 80 },
  env: {
    SETTING_EXTERNAL_HOST: "${{ PLOYZ_PUBLIC_DOMAIN }}",
    SETTING_ZULIP_ADMINISTRATOR: inputRef("OWNER_EMAIL"),
    LOADBALANCER_IPS: "10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,fc00::/7",
    AUTO_BACKUP_ENABLED: "False",
    CONFIG_application_server__queue_workers_multiprocess: "False",
    SETTING_REMOTE_POSTGRES_HOST: db.env.PGHOST,
    SETTING_REMOTE_POSTGRES_PORT: db.env.PGPORT,
    SECRETS_postgres_password: db.env.PGPASSWORD,
    SETTING_MEMCACHED_LOCATION: `${memc.env.MEMCACHED_HOST}:${memc.env.MEMCACHED_PORT}`,
    SETTING_RABBITMQ_HOST: mq.env.RABBITMQ_HOST,
    SETTING_RABBITMQ_USERNAME: mq.env.RABBITMQ_USER,
    SECRETS_rabbitmq_password: mq.env.RABBITMQ_PASSWORD,
    SETTING_REDIS_HOST: cache.env.REDISHOST,
    SETTING_REDIS_PORT: cache.env.REDISPORT,
    SECRETS_redis_password: cache.env.REDISPASSWORD,
    SETTING_LOCAL_UPLOADS_DIR: "None",
    SETTING_S3_AUTH_UPLOADS_BUCKET: "zulip-uploads",
    SETTING_S3_AVATAR_BUCKET: "zulip-avatars",
    SETTING_S3_ENDPOINT_URL: s3.env.S3_ENDPOINT,
    SETTING_S3_REGION: s3.env.S3_REGION,
    SETTING_S3_ADDRESSING_STYLE: "path",
    SETTING_S3_AVATAR_PUBLIC_URL_PREFIX: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}/zulip-avatars/`,
    SECRETS_s3_key: s3.env.S3_ACCESS_KEY_ID,
    SECRETS_s3_secret_key: s3.env.S3_SECRET_ACCESS_KEY,
    SECRETS_secret_key: secret(64),
    SECRETS_avatar_salt: hex(32),
    SECRETS_shared_secret: hex(32),
    SECRETS_camo_key: secret(64),
    SECRETS_zulip_org_key: secret(64),
    SECRETS_zulip_org_id: uuid(),
    ZULIP_ORG_NAME: inputRef("ORG_NAME"),
    ZULIP_OWNER_NAME: inputRef("OWNER_NAME"),
    ZULIP_OWNER_EMAIL: inputRef("OWNER_EMAIL"),
    ZULIP_OWNER_PASSWORD: inputRef("OWNER_PASSWORD"),
  },
});

export default template({
  id: "zulip",
  version,
  requires: ["healthcheck_port", "long_healthcheck", "uuid"],
  appVersion: "13.5",
  name: "Zulip",
  description: "Open-source team chat organized into channels and topics, with search, file sharing and apps for every platform, on PostgreSQL, Redis, RabbitMQ and S3 storage.",
  category: "communication",
  icon: "zulip",
  inputs: [
    input.string("ORG_NAME", {
      label: "Organization name",
      hint: "Your team or community's name, shown across Zulip. You can change it later in Zulip.",
      required: true,
      maxLength: 40,
    }),
    input.string("OWNER_NAME", {
      label: "Your name",
      hint: "Your name as others see it in Zulip.",
      required: true,
      maxLength: 60,
    }),
    input.string("OWNER_EMAIL", {
      label: "Your email",
      hint: "You sign in to Zulip with it, as the organization's owner. Zulip also sends its server error reports here once you set up email.",
      required: true,
      format: "email",
    }),
    input.secret("OWNER_PASSWORD", {
      label: "Your password",
      hint: "At least 8 characters. You sign in with it; change it later in Zulip.",
      minLength: 8,
      maxLength: 100,
    }),
  ],
  services: [app, db.service, cache.service, memc.service, mq.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...mq.volumes, ...s3.volumes],
  configs: [
    config("setup", [{ name: "create_organization.py", content: createOrganization }], [{ service: "zulip", path: "/opt/ployz" }]),
    ...s3.configs,
  ],
  groups: [group("Zulip", ["zulip", "postgres", "redis", "memcached", "rabbitmq", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["zulip", "team chat", "chat", "slack alternative", "microsoft teams alternative", "topics", "threads", "postgres", "rabbitmq"],
  website: "https://zulip.com",
  repository: "https://github.com/zulip/zulip",
  docs: "https://zulip.readthedocs.io/en/stable/production/index.html",
  author: "getployz",
  primaryKeyword: "zulip self hosted",
  secondaryKeywords: [
    "self host zulip",
    "zulip docker",
    "zulip server",
    "open source slack alternative",
    "self hosted team chat",
  ],
  title: "Self-host Zulip, the open-source team chat with topics",
  summary: "Run a Zulip server on PostgreSQL, Redis, RabbitMQ and S3 storage on a server you rent: team chat in channels and topics, with no per-user fees.",
  about:
    "Zulip is open-source team chat. Like Slack, it has channels, direct messages, mentions, reactions, file sharing, search and apps for the web, desktop, iOS and Android. Unlike Slack, every message in a channel belongs to a topic, so several conversations run side by side without getting mixed up, and you can catch up on a busy channel one topic at a time.\n\nIt suits a team, an open-source project or a community that wants its chat on its own server, with no per-user fees and its full history searchable. This template runs Zulip's official Docker image on PostgreSQL, Redis, memcached, RabbitMQ and an S3 store for uploads and avatars, so the zulip service keeps nothing on disk. It creates your organization and your owner account from what you enter at install.",
  replaces: [
    {
      name: "Slack Pro",
      url: "https://slack.com/pricing",
      price: "$8.75 per user a month",
    },
    {
      name: "Zulip Cloud Standard",
      url: "https://zulip.com/plans/",
      price: "$6.67 per user a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Zulip asks for at least 2 GB of memory for itself; with its databases the template uses about 2.5 GB.",
  },
  firstSteps: [
    "Open your Zulip address, shown on the zulip service in the dashboard, once the deploy finishes. The first deploy sets up Zulip and its database first, which takes several minutes.",
    "Sign in with the email and password you gave at install. You're the owner of the organization the template created; Zulip asks once who may see your email address.",
    "Open **#general**, pick a topic such as `hello`, and send your first message. Every message in a channel goes to a topic, so each conversation keeps its own thread.",
    "Choose the gear icon → **Invite users**, enter your teammates' emails or choose **Generate invite link**, and send them the link. Once email is set up, Zulip emails invitations itself.",
  ],
  faqs: [
    {
      q: "Is self-hosted Zulip free?",
      a: "Yes. Zulip is open source under the Apache 2.0 license, with every feature and no limit on users or message history. You pay your hosting provider for the server. Mobile push notifications go through Zulip's push service, which is free for small organizations and needs a plan for larger ones.",
    },
    {
      q: "Who can open my Zulip?",
      a: "Anyone with the address reaches Zulip's sign-in page, and Zulip's desktop and mobile apps connect to the same address, so there's no Ployz login in front of it. Zulip keeps its own accounts, and only people you invite can join unless you change **Organization permissions** → **Joining the organization**.",
    },
    {
      q: "Does Zulip send email?",
      a: "Not until you add an SMTP server. You signed in with a password, so you don't need email to start, and invite links work without it. For emailed invitations, password resets and missed-message notifications, add `SETTING_EMAIL_HOST`, `SETTING_EMAIL_HOST_USER`, `SETTING_EMAIL_PORT=587`, `SETTING_EMAIL_USE_TLS=True`, `SETTING_NOREPLY_EMAIL_ADDRESS` and a Sealed `SECRETS_email_password` to the zulip service and deploy. Until then Zulip drops outgoing mail without logging it.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Zulip serves avatars, organization logos and custom emoji straight from the S3 store, so browsers load them from the s3 service's address, and anyone may read the `zulip-avatars` bucket. Files people share in messages are in the private `zulip-uploads` bucket, and Zulip hands them only to people signed in who may see the message.",
    },
    {
      q: "Where does Zulip keep my data?",
      a: "Messages, users, channels and settings are in the postgres service. Uploaded files and avatars are in the S3 store. Redis, memcached and RabbitMQ hold caches, rate limits and Zulip's work queues. The zulip service keeps nothing on disk, and Zulip's generated keys are install variables, so a redeploy keeps everyone signed in.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add it to the zulip service in the dashboard and point its DNS at your server, then deploy. Zulip's address follows the first domain on the zulip service when you deploy, so links in Zulip and in its apps use it. Sign in again in Zulip's desktop and mobile apps with the new address.",
    },
    {
      q: "How good is Zulip's search here?",
      a: "Search works on every message, with Zulip's operators for channels, topics, people and dates. It uses PostgreSQL's built-in English stemming, since the stock PostgreSQL image doesn't carry the extra dictionary files Zulip's own database image adds, so a few word forms match less well than on Zulip Cloud.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: ["mattermost", "rocketchat", "matrix"],
};
