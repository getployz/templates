import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["penpot", "design", "prototyping", "ui-design", "figma-alternative", "svg", "postgres"],
  website: "https://penpot.app",
  repository: "https://github.com/penpot/penpot",
  docs: "https://help.penpot.app",
  author: "getployz",
  primaryKeyword: "penpot self hosted",
  secondaryKeywords: [
    "self host penpot",
    "penpot docker",
    "penpot docker compose",
    "open source figma alternative",
    "figma alternative self hosted",
    "deploy penpot",
  ],
  title: "Self-host Penpot, the open-source Figma alternative",
  summary: "Run Penpot on PostgreSQL, Valkey and S3 storage on a server you rent: open-source design and prototyping for your team, with no per-editor bill.",
  about:
    "Penpot is an open-source design and prototyping tool that runs in the browser, in the spirit of Figma. Teams draw boards, components and design tokens together in real time, build clickable prototypes, and hand off to developers with an Inspect tab that shows CSS, SVG and HTML. Its files are open standards (SVG, CSS and JSON), so nothing is locked in a proprietary format.\n\nThis template runs Penpot's official images the way its Docker Compose file does: the frontend that serves the app, the backend with its API and background jobs, and the exporter that renders exports on the server. PostgreSQL keeps users and files, Valkey carries live notifications, and an S3 store holds images, fonts and thumbnails, so none of the Penpot services keeps anything on disk.",
  replaces: [
    {
      name: "Figma Professional",
      url: "https://www.figma.com/pricing/",
      price: "$16 per full seat a month",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Penpot's backend runs on Java and its exporter runs a headless browser, so give a busy team 8 GB.",
  },
  firstSteps: [
    "Open your Penpot address, shown on the penpot service in the dashboard, once the deploy finishes.",
    "Choose **Create an account**, enter your name, email and a password (at least 8 characters, with a capital letter and a number), and choose **Create an account**. Penpot signs you in at once, with no confirmation email. Answer or skip the three onboarding questions.",
    "Choose **+ New project**, name it, then **+ New File** on the project and open the file. Draw a board with **B**, then shapes inside it with **R** for a rectangle and **E** for an ellipse.",
    "Select the board, choose **+** next to **Export** in the right panel, pick **PNG** and choose **Export 1 element** to download it.",
    "Anyone with your address can create an account until you close sign-up: see the FAQ **Who can sign up?** Create a team for your teammates (your personal projects can't take members), invite them from **Team management** → **Invitations** first, and use **Copy link** on each invitation to send it yourself.",
  ],
  faqs: [
    {
      q: "Is self-hosted Penpot free?",
      a: "Yes. Penpot is open source under the Mozilla Public License 2.0, and the self-hosted version has every feature, with no limit on editors, files or projects. You pay your hosting provider for the server.",
    },
    {
      q: "Who can sign up?",
      a: "Anyone who opens your Penpot address can create an account, because Penpot needs open sign-up for its first account. Once your team is in, turn it off: open the backend service in the Ployz dashboard, add ` disable-registration` to the end of its `PENPOT_FLAGS` variable and deploy. The penpot and exporter services read the same variable, so the **Create an account** link goes away too. People you invite from **Team management** → **Invitations** can still create their account from the invitation link.",
    },
    {
      q: "Why don't invitations and password resets arrive by email?",
      a: "The template doesn't set up email, and Penpot sends nothing without it. Penpot doesn't ask new accounts to confirm their email, so sign-up works without mail. To invite someone, open your team (not your personal projects), choose **Team management** → **Invitations** → **Invite people**, then choose **Copy link** on the invitation and send the link yourself. To send mail, add `enable-smtp` to `PENPOT_FLAGS` on the backend service and set `PENPOT_SMTP_HOST`, `PENPOT_SMTP_PORT`, `PENPOT_SMTP_USERNAME`, `PENPOT_SMTP_PASSWORD` (as a Sealed variable), `PENPOT_SMTP_TLS` and `PENPOT_SMTP_DEFAULT_FROM` there, as in Penpot's [email configuration](https://help.penpot.app/technical-guide/configuration/).",
    },
    {
      q: "What does each service do?",
      a: "**penpot** is the public frontend: it serves the app and passes API calls, live updates and exports to the other services. **backend** holds the API, saves files to PostgreSQL and runs background jobs such as thumbnails and file garbage collection. **exporter** renders boards and shapes in a headless browser for exports made through the API and plugins. **valkey** carries live notifications between the backend and the exporter, and **s3** stores images, fonts and thumbnails.",
    },
    {
      q: "Do exports use the exporter service?",
      a: "Penpot 2.20 renders the PNG, JPEG, WebP, SVG and PDF exports you make from the Export panel in your browser, with its WebGL renderer, so they work even while the exporter restarts. The exporter renders exports that plugins and the API ask for, and exports from files that still use the older renderer. Keep it running.",
    },
    {
      q: "Where are my designs stored?",
      a: "Files, projects, teams and comments are in the PostgreSQL service. Uploaded images, fonts and thumbnails go to the S3 store in the template, which only the backend reaches; the frontend fetches files from it for the browser, so it has no public address. The backend generates `PENPOT_SECRET_KEY`, which signs sessions and is shared with the exporter; keep it.",
    },
    {
      q: "How is this different from Penpot's Docker Compose?",
      a: "It runs the same official frontend, backend and exporter images on Penpot's 2.20 line, with PostgreSQL and Valkey. It stores assets in S3 instead of a shared volume, turns email confirmation off because no mail server is set up, and leaves out the admin console, the MCP server and Mailpit. Ployz adds the https address, generated database, Valkey and S3 credentials and the secret key, so there's no `.env` file to edit or reverse proxy to set up.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the penpot service in the dashboard and point its DNS at your server. `PENPOT_PUBLIC_URI` follows the first domain on the penpot service, so the backend and exporter pick it up when you deploy.",
    },
    {
      q: "How do I back up Penpot?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the volumes of the postgres and s3 services to it, hourly when they change: see [Back up volumes](/docs/services/backups). The postgres volume has your files and accounts, and the s3 volume has images and fonts; restore both together. You can also export a file from Penpot's menu as a `.penpot` file.",
    },
  ],
  pairsWith: ["gitea", "mattermost", "n8n"],
  verified: "2026-12-16",
};

import { config, group, hex, postgres, ref, seaweedfs, service, template, valkey } from "../../src/helpers.ts";

const version = 1;
const image = "2.20";

const db = postgres("postgres", { database: "penpot" });
const queue = valkey("valkey");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "penpot" });

const upstreams = config(
  "penpot-upstreams",
  [
    {
      name: "ployz-upstreams.conf",
      content: [
        "upstream penpot_backend { zone penpot_backend 64k; server ${{ backend.PLOYZ_PRIVATE_DOMAIN }}:6060 resolve; }",
        "upstream penpot_exporter { zone penpot_exporter 64k; server ${{ exporter.PLOYZ_PRIVATE_DOMAIN }}:6061 resolve; }",
        "",
      ].join("\n"),
    },
  ],
  [{ service: "penpot", path: "/etc/nginx/overrides/http.d" }],
);

const frontend = service("penpot", {
  image: `penpotapp/frontend:${image}`,
  template: { id: "penpot", version },
  startCommand: [
    "sh",
    "-c",
    `sed -i 's|proxy_set_header Authorization "";|& proxy_set_header X-Forwarded-Host "";|' /etc/nginx/nginx.conf && exec nginx -g "daemon off;"`,
  ],
  healthcheck: { path: "/", timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    PORT: "8080",
    PENPOT_FLAGS: ref("backend", "PENPOT_FLAGS"),
    PENPOT_PUBLIC_URI: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    PENPOT_BACKEND_URI: "http://penpot_backend",
    PENPOT_EXPORTER_URI: "http://penpot_exporter",
  },
});

const backend = service("backend", {
  image: `penpotapp/backend:${image}`,
  healthcheck: { path: "/readyz", timeoutSeconds: 300 },
  env: {
    PORT: "6060",
    PENPOT_FLAGS: "disable-email-verification disable-admin-console",
    PENPOT_PUBLIC_URI: `https://${ref("penpot", "PLOYZ_PUBLIC_DOMAIN")}`,
    PENPOT_SECRET_KEY: hex(64),
    PENPOT_DATABASE_URI: `postgresql://${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`,
    PENPOT_DATABASE_USERNAME: db.env.PGUSER,
    PENPOT_DATABASE_PASSWORD: db.env.PGPASSWORD,
    PENPOT_REDIS_URI: queue.env.REDIS_URL,
    PENPOT_OBJECTS_STORAGE_BACKEND: "s3",
    PENPOT_OBJECTS_STORAGE_S3_ENDPOINT: s3.env.S3_ENDPOINT,
    PENPOT_OBJECTS_STORAGE_S3_REGION: s3.env.S3_REGION,
    PENPOT_OBJECTS_STORAGE_S3_BUCKET: "penpot",
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

const exporter = service("exporter", {
  image: `penpotapp/exporter:${image}`,
  healthcheck: { path: "/readyz", timeoutSeconds: 120 },
  env: {
    PORT: "6061",
    PENPOT_FLAGS: ref("backend", "PENPOT_FLAGS"),
    PENPOT_PUBLIC_URI: ref("backend", "PENPOT_PUBLIC_URI"),
    PENPOT_INTERNAL_URI: "http://${{ penpot.PLOYZ_PRIVATE_DOMAIN }}:8080",
    PENPOT_SECRET_KEY: ref("backend", "PENPOT_SECRET_KEY"),
    PENPOT_REDIS_URI: queue.env.REDIS_URL,
  },
});

export default template({
  id: "penpot",
  version,
  requires: [],
  appVersion: image,
  name: "Penpot",
  description: "Open-source design and prototyping for teams, a Figma alternative, on PostgreSQL, Valkey and S3 storage.",
  category: "productivity",
  icon: "penpot",
  services: [frontend, backend, exporter, db.service, queue.service, s3.service],
  volumes: [...db.volumes, ...queue.volumes, ...s3.volumes],
  configs: [upstreams],
  groups: [group("Penpot", ["penpot", "backend", "exporter", "postgres", "valkey", "s3"])],
});
