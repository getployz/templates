import { config, group, hex, input, inputRef, postgres, redis, ref, rustfs, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["documenso", "e-signature", "document-signing", "pdf", "docusign-alternative", "postgres"],
  website: "https://documenso.com",
  repository: "https://github.com/documenso/documenso",
  docs: "https://docs.documenso.com/docs/self-hosting",
  author: "getployz",
  primaryKeyword: "documenso self hosted",
  secondaryKeywords: [
    "self host documenso",
    "documenso docker",
    "open source docusign alternative",
    "self hosted e-signature",
    "open source document signing",
  ],
  title: "Self-host Documenso, the open-source DocuSign alternative",
  summary: "Run Documenso on PostgreSQL, Redis and S3 storage on a server you rent: send PDFs for e-signatures, sealed with your own signing certificate.",
  about:
    "Documenso is an open-source app for signing documents online, built as an alternative to DocuSign. You upload a PDF, add recipients, place signature, name, date and text fields on it, and send it. Each recipient signs in the browser from an emailed link, and Documenso seals the finished PDF with a digital signature and a certificate of completion that records who signed and when.\n\nIt suits a person or team that sends contracts and agreements and wants the documents on a server it owns, with no per-envelope or per-seat bill. Documenso has organisations, teams, reusable templates, direct signing links, webhooks and an API. This template runs it on PostgreSQL, with Redis for its background jobs and an S3 store for documents. It makes a signing certificate for your instance on first start and keeps it in the S3 store, so the documenso service keeps nothing on disk. Documenso emails each signer and verifies new accounts by email, so you give it your SMTP server when you install.",
  replaces: [
    {
      name: "DocuSign eSignature Standard",
      url: "https://ecom.docusign.com/plans-and-pricing/esignature",
      price: "$30 per user a month billed yearly",
    },
    {
      name: "Documenso Teams",
      url: "https://documenso.com/pricing",
      price: "$40 a month billed yearly for 5 users",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "Open your Documenso address, shown on the documenso service in the Ployz dashboard, once the deploy finishes.",
    "Choose **Sign up**, enter your name, email and a password, draw your signature in **Sign Here**, and choose **Create account**. Documenso emails you a confirmation link through your SMTP server; open it and choose **Continue** to land on your documents.",
    "Choose **Upload Document** and pick a PDF. Under **Recipients**, choose **Add Myself** or enter a signer's email and name, then choose **Add Fields**, pick **Signature** and click where it goes on the page.",
    "Choose **Send Document**, then **Send**. Each recipient gets an email with a signing link. Once everyone has signed, Documenso emails the sealed PDF to everyone and the document shows **Completed**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Documenso free?",
      a: "Yes. Documenso is open source under the AGPLv3, and the community edition has unlimited documents, recipients, templates, teams and API access with no plan limits. Enterprise features such as SSO for organisations and advanced signature levels need a paid license from Documenso. You pay your hosting provider for the server.",
    },
    {
      q: "Why does Documenso need an SMTP server?",
      a: "Documenso sends each recipient their signing link by email, and it won't let a new account sign in until its email address is confirmed through a link it emails. Without email, nobody can sign in, not even you. Use any SMTP service, such as Resend, Brevo, Postmark, Mailgun or Amazon SES, and fill in its host, port, username, password and a sender address it accepts when you install. For a server that only offers implicit TLS on port 465, set the port to 465 and add `NEXT_PRIVATE_SMTP_SECURE=true` to the documenso service.",
    },
    {
      q: "Who can sign up to my Documenso?",
      a: "Anyone who can reach the address and confirm an email address can create an account, and Documenso keeps its own accounts, so there's no Ployz login in front of it. Signers don't need an account: they open their signing links. Once you and your colleagues have signed up, add `NEXT_PUBLIC_DISABLE_SIGNUP=true` to the documenso service and deploy to close sign-up, or set `NEXT_PRIVATE_ALLOWED_SIGNUP_DOMAINS` to your company's email domain.",
    },
    {
      q: "How are documents signed, and what's the certificate?",
      a: "Documenso seals every completed document with a digital signature from a signing certificate, so any later change to the PDF shows. On its first start the template makes a self-signed certificate for your Documenso address, protects it with a generated passphrase, and saves it in the S3 store, so every deploy and every copy of the service signs with the same one. PDF readers show a self-signed certificate as not trusted. To sign with a certificate from a certificate authority, add its `.p12` file as base64 in a Sealed `NEXT_PRIVATE_SIGNING_LOCAL_FILE_CONTENTS` variable on the documenso service, set `NEXT_PRIVATE_SIGNING_PASSPHRASE` to its password, and deploy.",
    },
    {
      q: "Is a Documenso signature legally binding?",
      a: "Documenso records each signer's email, IP address and time in an audit log and a certificate of completion, which meets e-signature laws such as ESIGN and eIDAS for simple electronic signatures. Advanced and qualified signatures need a trust service provider and Documenso's enterprise license.",
    },
    {
      q: "Where does Documenso keep my data?",
      a: "Accounts, documents' metadata, fields, audit logs and settings live in the PostgreSQL service. Uploaded PDFs, signed PDFs and the signing certificate go to the `documenso` bucket in the S3 store, and Redis holds the queue of background jobs such as emails and sealing. The documenso service keeps nothing on disk, so it can move between servers. The template generates `NEXTAUTH_SECRET` and two encryption keys at install; keep them, because Documenso encrypts saved secrets such as two-factor keys with them.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "Documenso's API hands out short-lived signed links straight to files in S3, for uploading a document and for downloading a signed one, so those links have to work from outside your servers. Every request needs the store's generated keys or a signed link, so nobody can list or read documents without one.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 558,
    services: {
      documenso: 418,
      postgres: 80,
      redis: 6,
      s3: 54,
    },
    diskMb: 17,
  },
  pairsWith: ["n8n", "twenty", "calcom", "mailpit"],
};

const db = postgres("postgres", { database: "documenso" });
const cache = redis("redis");
const s3 = rustfs("s3", { sizeGb: 10, buckets: "documenso", public: true });
const certScript = "/etc/documenso-signing/signing-cert.mjs";

const signing = config(
  "signing",
  [
    {
      name: "signing-cert.mjs",
      content: `import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const { S3Client, GetObjectCommand, PutObjectCommand } = createRequire("/app/apps/remix/")("@aws-sdk/client-s3");
const env = process.env;
const object = { Bucket: env.NEXT_PRIVATE_UPLOAD_BUCKET, Key: "signing/cert.p12" };
const s3 = new S3Client({
  endpoint: env.NEXT_PRIVATE_UPLOAD_ENDPOINT,
  region: env.NEXT_PRIVATE_UPLOAD_REGION,
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
  credentials: { accessKeyId: env.NEXT_PRIVATE_UPLOAD_ACCESS_KEY_ID, secretAccessKey: env.NEXT_PRIVATE_UPLOAD_SECRET_ACCESS_KEY },
});

const saved = async () => {
  try {
    return await (await s3.send(new GetObjectCommand(object))).Body.transformToByteArray();
  } catch (error) {
    if (error.name === "NoSuchKey") return null;
    throw error;
  }
};

const create = () => {
  const dir = mkdtempSync("/tmp/cert-");
  const openssl = (...args) => execFileSync("openssl", args, { cwd: dir, stdio: ["ignore", "ignore", "inherit"] });
  openssl("req", "-quiet", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "key.pem", "-out", "cert.pem", "-days", "3650", "-subj", \`/O=Documenso/CN=\${new URL(env.NEXT_PUBLIC_WEBAPP_URL).hostname}\`);
  openssl("pkcs12", "-export", "-inkey", "key.pem", "-in", "cert.pem", "-out", "cert.p12", "-passout", "env:NEXT_PRIVATE_SIGNING_PASSPHRASE");
  const p12 = readFileSync(join(dir, "cert.p12"));
  rmSync(dir, { recursive: true });
  return p12;
};

let p12 = await saved();
if (p12 === null) {
  p12 = create();
  try {
    await s3.send(new PutObjectCommand({ ...object, Body: p12, IfNoneMatch: "*" }));
    console.log("Created a signing certificate and saved it to S3");
  } catch (error) {
    if (error.$metadata?.httpStatusCode !== 412) throw error;
    p12 = await saved();
  }
}
mkdirSync(dirname(env.NEXT_PRIVATE_SIGNING_LOCAL_FILE_PATH), { recursive: true });
writeFileSync(env.NEXT_PRIVATE_SIGNING_LOCAL_FILE_PATH, p12, { mode: 0o600 });
`,
    },
  ],
  [{ service: "documenso", path: "/etc/documenso-signing" }],
);

const app = service("documenso", {
  image: "documenso/documenso:v2.23.1",
  template: { id: "documenso", version: 2 },
  startCommand: ["sh", "-c", `node ${certScript} && exec sh start.sh`],
  healthcheck: { path: "/api/health", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    NEXT_PUBLIC_WEBAPP_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    NEXT_PRIVATE_INTERNAL_WEBAPP_URL: "http://localhost:3000",
    NEXTAUTH_SECRET: hex(32),
    NEXT_PRIVATE_ENCRYPTION_KEY: hex(32),
    NEXT_PRIVATE_ENCRYPTION_SECONDARY_KEY: hex(32),
    NEXT_PRIVATE_DATABASE_URL: db.env.DATABASE_URL,
    NEXT_PRIVATE_JOBS_PROVIDER: "bullmq",
    NEXT_PRIVATE_REDIS_URL: cache.env.REDIS_URL,
    NEXT_PUBLIC_UPLOAD_TRANSPORT: "s3",
    NEXT_PRIVATE_UPLOAD_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    NEXT_PRIVATE_UPLOAD_FORCE_PATH_STYLE: "true",
    NEXT_PRIVATE_UPLOAD_REGION: s3.env.S3_REGION,
    NEXT_PRIVATE_UPLOAD_BUCKET: "documenso",
    NEXT_PRIVATE_UPLOAD_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    NEXT_PRIVATE_UPLOAD_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
    NEXT_PRIVATE_SIGNING_TRANSPORT: "local",
    NEXT_PRIVATE_SIGNING_LOCAL_FILE_PATH: "/tmp/documenso/cert.p12",
    NEXT_PRIVATE_SIGNING_PASSPHRASE: hex(32),
    NEXT_PRIVATE_SMTP_TRANSPORT: "smtp-auth",
    NEXT_PRIVATE_SMTP_HOST: inputRef("SMTP_HOST"),
    NEXT_PRIVATE_SMTP_PORT: inputRef("SMTP_PORT"),
    NEXT_PRIVATE_SMTP_USERNAME: inputRef("SMTP_USERNAME"),
    NEXT_PRIVATE_SMTP_PASSWORD: inputRef("SMTP_PASSWORD"),
    NEXT_PRIVATE_SMTP_FROM_NAME: "Documenso",
    NEXT_PRIVATE_SMTP_FROM_ADDRESS: inputRef("SMTP_FROM"),
  },
});

export default template({
  id: "documenso",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "2.23",
  name: "Documenso",
  description: "Open-source document signing, a DocuSign alternative, with its own signing certificate, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "documenso",
  inputs: [
    input.string("SMTP_HOST", {
      label: "SMTP server",
      hint: "Documenso emails signing links and confirms new accounts by email, so it needs a mail server, such as smtp.resend.com or smtp-relay.brevo.com. Letters, digits, dots and dashes only.",
      required: true,
      pattern: "[A-Za-z0-9.-]+",
    }),
    input.number("SMTP_PORT", {
      label: "SMTP port",
      hint: "587 for STARTTLS, which most providers offer.",
      required: true,
      default: 587,
      min: 1,
      max: 65535,
    }),
    input.string("SMTP_USERNAME", {
      label: "SMTP username",
      hint: "Leave empty if your SMTP server needs no sign-in.",
    }),
    input.secret("SMTP_PASSWORD", {
      label: "SMTP password",
      hint: "Your SMTP password or API key. Leave empty if your SMTP server needs no sign-in.",
      required: false,
    }),
    input.string("SMTP_FROM", {
      label: "Sender address",
      hint: "The address Documenso's emails come from, which your SMTP provider must accept, such as sign@yourdomain.com.",
      required: true,
      format: "email",
    }),
  ],
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  configs: [signing, ...s3.configs],
  groups: [group("Documenso", ["documenso", "postgres", "redis", "s3"])],
});
