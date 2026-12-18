import { group, input, inputRef, postgres, rustfs, secret, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "labelstudio" });
const s3 = rustfs("s3", { sizeGb: 20, buckets: "label-studio" });

const app = service("label-studio", {
  image: "heartexlabs/label-studio:1.23.2",
  template: { id: "label-studio", version },
  startCommand: "label-studio-uwsgi",
  healthcheck: { path: "/health/", port: 8000, timeoutSeconds: 300 },
  public: { port: 8000 },
  env: {
    LABEL_STUDIO_HOST: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    CSRF_TRUSTED_ORIGINS: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    SESSION_COOKIE_SECURE: "1",
    SECRET_KEY: secret(50),
    LABEL_STUDIO_USERNAME: inputRef("ADMIN_EMAIL"),
    LABEL_STUDIO_PASSWORD: inputRef("ADMIN_PASSWORD"),
    LABEL_STUDIO_DISABLE_SIGNUP_WITHOUT_LINK: "true",
    DJANGO_DB: "default",
    POSTGRE_HOST: db.env.PGHOST,
    POSTGRE_PORT: db.env.PGPORT,
    POSTGRE_USER: db.env.PGUSER,
    POSTGRE_PASSWORD: db.env.PGPASSWORD,
    POSTGRE_NAME: db.env.PGDATABASE,
    STORAGE_TYPE: "s3",
    STORAGE_AWS_ENDPOINT_URL: s3.env.S3_ENDPOINT,
    STORAGE_AWS_REGION_NAME: s3.env.S3_REGION,
    STORAGE_AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    STORAGE_AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    STORAGE_AWS_BUCKET_NAME: "label-studio",
    USE_NGINX_FOR_UPLOADS: "false",
    SENTRY_DSN: "",
    FRONTEND_SENTRY_DSN: "",
    COLLECT_ANALYTICS: "false",
  },
});

export default template({
  id: "label-studio",
  version,
  requires: ["healthcheck_port"],
  appVersion: "1.23",
  name: "Label Studio",
  description: "A data labeling tool for images, text, audio, video and time series, for training and evaluating ML and LLM models, on PostgreSQL and S3 storage.",
  category: "ai",
  icon: "label-studio",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Your email",
      hint: "You sign in to Label Studio with it, as its first user.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Your password",
      hint: "At least 12 characters. You sign in to Label Studio with it, so save it in your password manager.",
      minLength: 12,
    }),
  ],
  services: [app, db.service, s3.service],
  volumes: [...db.volumes, ...s3.volumes],
  groups: [group("Label Studio", ["label-studio", "postgres", "s3"])],
});

export const meta: TemplateMeta = {
  tags: ["label-studio", "data-labeling", "annotation", "machine-learning", "llm-evaluation", "computer-vision", "nlp", "postgres", "s3"],
  website: "https://labelstud.io",
  repository: "https://github.com/HumanSignal/label-studio",
  docs: "https://labelstud.io/guide/",
  author: "getployz",
  primaryKeyword: "label studio self hosted",
  secondaryKeywords: [
    "label studio docker",
    "self host label studio",
    "label studio postgres",
    "open source data labeling tool",
    "self hosted annotation tool",
  ],
  title: "Self-host Label Studio, the open source data labeling tool",
  summary: "Run Label Studio on PostgreSQL and S3 storage on a server you rent: label images, text, audio and video with your team, and export training data.",
  about:
    "Label Studio is a data labeling and annotation tool from HumanSignal. You set up a project from one of its templates (object detection with boxes or polygons, image or text classification, named entities, audio transcription, video tracking, LLM response grading and many more) or write your own labeling interface in its XML config. Then you import data, label it task by task in the browser, and export the results as JSON, CSV, COCO, YOLO, Pascal VOC and other formats your training code reads. It can also connect to an ML backend for pre-labels and to S3, Google Cloud or Azure buckets for data.\n\nThis template runs the Community Edition with PostgreSQL for projects and labels, and keeps uploaded files in an S3 store, so the Label Studio service keeps nothing on disk. You choose the first account's email and password at install, and sign-up is closed to anyone without an invite link.",
  replaces: [
    {
      name: "Label Studio Starter Cloud",
      url: "https://humansignal.com/pricing/",
      price: "$99 a month, plus $49 for each extra user",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 2,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. For large image, audio or video datasets, grow the s3 volume (20 GB) and the server's disk.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the label-studio service in the dashboard. The first start sets up the database, so it can take a minute or two.",
    "Sign in with the email and password you chose at install. Sign-up is closed, so nobody else can make an account without your invite link.",
    "Choose **Create Project**, name it, open **Labeling Setup** and pick a template such as **Object Detection with Bounding Boxes** or **Text Classification**, then open **Data Import**, upload a few images or a CSV, and choose **Save**.",
    "Choose **Label All Tasks**, draw or pick your labels on the first task and choose **Submit**. When you're done, choose **Export** on the project and download the labels in the format your training code reads, such as JSON, COCO or YOLO.",
  ],
  faqs: [
    {
      q: "Is self-hosted Label Studio free?",
      a: "Yes. The Community Edition is open source under the Apache 2.0 license, with no user or task limits. You pay your hosting provider for the server. HumanSignal sells Starter Cloud and Enterprise editions with roles, reviews and SSO; this template runs the Community Edition.",
    },
    {
      q: "How do I sign in the first time?",
      a: "With the email and password you typed at install: Label Studio creates that account on its first start. Ployz seals the password, so the dashboard can't show it again. Label Studio keeps its own accounts, so there's no Ployz login in front of it. To change your password later, use **Account & Settings** in Label Studio; changing `LABEL_STUDIO_PASSWORD` on the service afterwards doesn't change it. Don't change `LABEL_STUDIO_USERNAME` either: Label Studio would add a second account with that email instead of renaming yours.",
    },
    {
      q: "How do I add my team?",
      a: "Choose **Invite Members** on the Label Studio home page, or open **Organization** from the menu at the top left and choose **Add Members**, then **Copy link** and send it. Anyone with that link can make an account, so share it only with people you mean to add; **Reset Link** makes a new one and stops the old. Sign-up without the link is closed. In the Community Edition everyone in the organization sees every project and can do everything, including inviting people; roles and per-project access are in HumanSignal's paid editions.",
    },
    {
      q: "Where does Label Studio keep my data?",
      a: "Projects, tasks, labels and accounts are in PostgreSQL, and files you upload are in the template's own S3 store, which Label Studio streams back to signed-in people, so the store stays private. Both have volumes, so a redeploy loses nothing. Label Studio can also read data straight from your own S3, Google Cloud Storage or Azure bucket: add one under the project's **Settings** → **Cloud Storage**.",
    },
    {
      q: "Does Label Studio send email?",
      a: "No. The template sets up no mail server, and the Community Edition has no password reset by email; invites are links you copy and send yourself.",
    },
    {
      q: "Can I connect a model for pre-labeling?",
      a: "Yes. Run a Label Studio ML backend and add its URL under the project's **Settings** → **Model** to get predictions as pre-labels or interactive suggestions. Label Studio refuses private network addresses for ML backends and storage by default, to protect your Servers. To use a backend running in the same Ployz project, set `SSRF_PROTECTION_ENABLED=false` and `ML_BLOCK_LOCAL_IP=false` on the label-studio service and deploy.",
    },
    {
      q: "Does it send data to HumanSignal?",
      a: "Not your labels or files. The template turns off Label Studio's error reports to HumanSignal's Sentry and its usage analytics. Label Studio still checks PyPI for a newer version when it starts.",
    },
  ],
  license: "Apache-2.0",
  pairsWith: ["n8n", "docling-serve"],
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 755,
    services: {
      "label-studio": 674,
      postgres: 30,
      s3: 51,
    },
    diskMb: 17,
  },
};
