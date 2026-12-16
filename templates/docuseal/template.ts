import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["docuseal", "e-signature", "document-signing", "pdf", "forms", "docusign-alternative", "postgres"],
  website: "https://www.docuseal.com",
  repository: "https://github.com/docusealco/docuseal",
  docs: "https://www.docuseal.com/docs",
  author: "getployz",
  primaryKeyword: "docuseal self hosted",
  secondaryKeywords: [
    "self host docuseal",
    "docuseal docker",
    "open source e-signature",
    "docusign alternative self hosted",
    "open source document signing",
  ],
  title: "Self-host DocuSeal, the open-source document signing app",
  summary: "Run DocuSeal on PostgreSQL, Redis and S3 storage on a server you rent: send PDFs for legally binding e-signatures with no per-envelope bill.",
  about: "DocuSeal is an open-source app for signing documents online, in the spirit of DocuSign. You upload a PDF or Word file, drag signature, date, text and checkbox fields onto it, and send a link to each signer. They sign in the browser on any device, and DocuSeal seals the finished PDF with a signing certificate and an audit log.\n\nIt suits a team that sends contracts, forms and agreements and wants the documents on a server it owns. This template runs DocuSeal on PostgreSQL, with Redis for its background jobs and an S3 store for documents and signatures, so the DocuSeal service keeps nothing on disk.",
  replaces: [
    {
      name: "DocuSign eSignature Standard",
      url: "https://ecom.docusign.com/plans-and-pricing/esignature",
      price: "$30 per user a month billed yearly",
    },
    {
      name: "DocuSeal Cloud Pro",
      url: "https://www.docuseal.com/pricing",
      price: "$20 per user a month",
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
    "Open your DocuSeal address, shown on the docuseal service in the Ployz dashboard, once the deploy finishes.",
    "DocuSeal opens on its setup form. Enter your name, your company name, your email and a password, leave **App URL** as it is, and choose **Submit**, then **Skip** the newsletter. This account is the admin, so do it right after the deploy.",
    "Choose **Upload** and pick a PDF; DocuSeal opens it in the editor. Choose **Signature** in the field list, drag a box where the signer signs, and choose **Save**.",
    "Choose **Sign it yourself**, then **Sign now**, draw your signature and choose **Sign and complete**, or choose **Send to recipients** to send it to a signer. The completed submission, its signed PDF and its audit log show on the document's page.",
  ],
  faqs: [
    {
      q: "Is self-hosted DocuSeal free?",
      a: "Yes. DocuSeal is open source under the AGPLv3, and uploading documents, adding fields, sending them to any number of signers and downloading signed PDFs work without paying DocuSeal. Pro features such as your logo on the signing page, user roles, bulk send, reminders and SSO need a paid on-premises license from DocuSeal. Your hosting provider bills you for the server.",
    },
    {
      q: "Who can open my DocuSeal?",
      a: "Anyone with the address reaches DocuSeal's own sign-in, and signers open their signing links at the same address. DocuSeal keeps its own accounts, so there's no Ployz login in front of it. The setup form makes the first account the admin; nobody can sign up after that, and you add people from **Settings → Users**.",
    },
    {
      q: "Where does DocuSeal keep my data?",
      a: "Users, templates, submissions and audit logs live in the PostgreSQL service. Uploaded documents, signatures and signed PDFs go to the S3 store in the template, and Redis holds DocuSeal's background jobs. The docuseal service keeps nothing on disk. The template generates `SECRET_KEY_BASE`, which signs sessions and file links and encrypts saved settings; keep it.",
    },
    {
      q: "Why does the S3 store have a public address?",
      a: "DocuSeal shows the pages of a document by sending the browser a short-lived signed link straight to the page image in S3, so the link has to work from outside your Servers. Every request still needs the store's generated keys or a signed link, so nobody can list or read documents without one.",
    },
    {
      q: "Why don't signers get an email?",
      a: "The template doesn't set up email. Add your SMTP server under **Settings → Email** in DocuSeal; it saves it in the database, so it stays across deploys. Without SMTP, DocuSeal drops each email but may still mark an invitation as sent, so copy each signer's link from the submission and send it yourself until email works.",
    },
    {
      q: "Is a DocuSeal signature legally binding?",
      a: "DocuSeal signs each completed document with a certificate made for your instance at setup and keeps an audit log of who signed, when and from where, which meets e-signature laws such as ESIGN and eIDAS for simple electronic signatures. PDF readers show the self-made certificate as not trusted until you upload your own under **Settings → E-Signature**.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-16",
  pairsWith: [
    "n8n",
    "twenty",
    "postgres",
  ],
};

import { group, hex, postgres, redis, ref, seaweedfs, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "docuseal" });
const cache = redis("redis");
const s3 = seaweedfs("s3", { sizeGb: 10, buckets: "docuseal", public: true });

const app = service("docuseal", {
  image: "docuseal/docuseal:3.4.3",
  template: { id: "docuseal", version: 3 },
  healthcheck: { path: "/up", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    SECRET_KEY_BASE: hex(64),
    DATABASE_URL: db.env.DATABASE_URL,
    REDIS_URL: cache.env.REDIS_URL,
    S3_ATTACHMENTS_BUCKET: "docuseal",
    S3_ENDPOINT: `https://${ref("s3", "PLOYZ_PUBLIC_DOMAIN")}`,
    AWS_REGION: s3.env.S3_REGION,
    AWS_ACCESS_KEY_ID: s3.env.S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: s3.env.S3_SECRET_ACCESS_KEY,
  },
});

export default template({
  id: "docuseal",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "3.4",
  name: "DocuSeal",
  description: "Open-source document signing with PDF form fields and audit logs, on PostgreSQL, Redis and S3 storage.",
  category: "productivity",
  icon: "docuseal",
  services: [app, db.service, cache.service, s3.service],
  volumes: [...db.volumes, ...cache.volumes, ...s3.volumes],
  groups: [group("DocuSeal", ["docuseal", "postgres", "redis", "s3"])],
});
