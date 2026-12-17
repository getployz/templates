import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["onlyoffice", "office-suite", "document-editor", "docx", "spreadsheets", "collaboration", "google-docs-alternative", "nextcloud"],
  website: "https://www.onlyoffice.com/docs",
  repository: "https://github.com/ONLYOFFICE/DocumentServer",
  docs: "https://helpcenter.onlyoffice.com/docs/installation/docs-community-install-docker.aspx",
  author: "getployz",
  primaryKeyword: "onlyoffice docker",
  secondaryKeywords: [
    "self host onlyoffice",
    "onlyoffice document server docker",
    "onlyoffice nextcloud docker",
    "onlyoffice docker compose",
    "google docs alternative self hosted",
    "self-hosted office suite",
  ],
  title: "Self-host OnlyOffice Docs with Nextcloud: a Google Docs alternative",
  summary: "Run OnlyOffice Docs with Nextcloud on your server: edit Word, Excel and PowerPoint files together in the browser, with files you own and no per-user bill.",
  about:
    "OnlyOffice Docs is an open-source office suite that runs in the browser. It opens and saves Word, Excel and PowerPoint files (.docx, .xlsx, .pptx) natively, plus PDF forms and OpenDocument files, and several people can edit the same document at once with comments, track changes and version history. Its editors look and behave much like Microsoft Office.\n\nOnlyOffice Docs is only the editor: it has no file list, accounts or sharing of its own, and opens documents that another app hands it. This template pairs it with Nextcloud, which keeps your files, accounts and sharing, so you get a complete Google Docs or Microsoft 365 alternative in one deploy. Nextcloud's OnlyOffice app is installed and connected for you, with a generated secret that signs every request between the two.",
  replaces: [
    {
      name: "Google Workspace Business Starter",
      url: "https://workspace.google.com/pricing",
      price: "$7 per user a month, billed yearly",
    },
    {
      name: "Microsoft 365 Business Basic",
      url: "https://www.microsoft.com/en-us/microsoft-365/business/compare-all-microsoft-365-business-products",
      price: "$7 per user a month, billed yearly",
    },
  ],
  minServer: {
    cpus: 2,
    memoryGb: 4,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. OnlyOffice Docs, Nextcloud, PostgreSQL and Redis use about 1 GB together before anyone opens a document.",
  },
  firstSteps: [
    "When you add the template, set the Nextcloud admin username and password. Nextcloud creates that account and connects OnlyOffice during the first deploy, which takes a few minutes.",
    "Open your Nextcloud address, shown on the nextcloud service in the dashboard, and sign in with that username and password.",
    "In **Files**, choose **+ New** → **New document**, name it and choose **Create**. The document opens in the OnlyOffice editor in the same tab.",
    "Type something, then close the editor. OnlyOffice saves the file back to Nextcloud a few seconds later. Upload a .docx, .xlsx or .pptx and click it to edit it the same way.",
    "Share a document from its **Share** button with another Nextcloud user, or with a public link that allows editing, to work on it together.",
  ],
  faqs: [
    {
      q: "Is self-hosted OnlyOffice free?",
      a: "Yes. OnlyOffice Docs Community Edition is open source under the AGPL-3.0 and free, and so is Nextcloud. You pay your hosting provider for the server. Since version 9.4 the Community Edition has no limit on connections open at once; OnlyOffice sells Enterprise and Developer editions with support and an admin panel.",
    },
    {
      q: "Can I use OnlyOffice Docs on its own?",
      a: "Not really. OnlyOffice Docs is an editing engine: it has no file manager, accounts or storage, and opens only documents that a host app such as Nextcloud, Seafile or your own app passes to it, signed with a shared secret. Opening its address shows a welcome page and nothing to edit. That's why this template runs it with Nextcloud, already connected.",
    },
    {
      q: "How do Nextcloud and OnlyOffice talk to each other?",
      a: "Your browser loads the editor from the onlyoffice service's public address. OnlyOffice then downloads the document from Nextcloud over the private network and sends the saved file back the same way. Every request between them is signed with `JWT_SECRET`, which the template generates and gives to both, so nobody else can use your OnlyOffice to open or save files. Nextcloud's settings for this are under **Administration settings** → **ONLYOFFICE**, and the template writes them again on every start.",
    },
    {
      q: "Who can open my documents?",
      a: "Only people with a Nextcloud account, or anyone you send a public share link to. Both Nextcloud and OnlyOffice keep their own checks, so there's no Ployz login in front of either. The OnlyOffice address only shows its welcome page and refuses any document request that isn't signed with the template's secret.",
    },
    {
      q: "How much memory does OnlyOffice need?",
      a: "Since version 9.4 OnlyOffice Docs runs as a single process with no database or queue of its own, and uses about 350 MB idle, more for each document open. With Nextcloud, PostgreSQL and Redis beside it, a 4 GB server works for a small team.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the nextcloud service for your files, and optionally another to the onlyoffice service. Both services read each other's address on every start, so the connection follows the new domains when you deploy.",
    },
    {
      q: "Where are my files?",
      a: "On the `nextcloud-data` volume, with Nextcloud's database in the postgres service. OnlyOffice only caches a working copy of each open document: it fetches the document from Nextcloud when you open it and saves it back a few seconds after the last person closes it.",
    },
    {
      q: "How do I update?",
      a: "The template follows OnlyOffice Docs 10.0 and Nextcloud 35, so each deploy picks up their latest patch releases. Nextcloud updates its OnlyOffice app from **Administration settings** → **Apps** → **Updates**.",
    },
  ],
  license: "AGPL-3.0-only",
  verified: "2026-12-16",
  pairsWith: ["nextcloud", "vaultwarden", "uptime-kuma"],
};

import { group, ref, secret, service, template } from "../../src/helpers.ts";
import { nextcloudStack } from "../nextcloud/nextcloud.ts";

const version = 3;

const connect = `#!/bin/sh
set -eu
occ() { php /var/www/html/occ "$@"; }
occ app:enable onlyoffice
occ config:system:set allow_local_remote_servers --value=true --type=boolean
occ config:app:set onlyoffice DocumentServerUrl --value="$ONLYOFFICE_URL/"
occ config:app:set onlyoffice DocumentServerInternalUrl --value="$ONLYOFFICE_INTERNAL_URL/"
occ config:app:set onlyoffice StorageUrl --value="http://$NEXTCLOUD_PRIVATE_HOST/"
occ config:app:set onlyoffice jwt_secret --value="$ONLYOFFICE_JWT_SECRET" >/dev/null
occ config:app:set onlyoffice jwt_header --value=Authorization
`;

const office = service("onlyoffice", {
  image: "onlyoffice/documentserver:10.0",
  template: { id: "onlyoffice", version },
  healthcheck: { path: "/healthcheck", port: 80, timeoutSeconds: 300 },
  public: { port: 80 },
  env: {
    JWT_ENABLED: "true",
    JWT_SECRET: { value: secret(48, "a-zA-Z0-9"), exported: true },
    JWT_HEADER: "Authorization",
    ALLOW_PRIVATE_IP_ADDRESS: "true",
  },
});

const stack = nextcloudStack({
  storage: "local",
  env: {
    ONLYOFFICE_URL: `https://${ref("onlyoffice", "PLOYZ_PUBLIC_DOMAIN")}`,
    ONLYOFFICE_INTERNAL_URL: `http://${ref("onlyoffice", "PLOYZ_PRIVATE_DOMAIN")}`,
    ONLYOFFICE_JWT_SECRET: ref("onlyoffice", "JWT_SECRET"),
    NEXTCLOUD_PRIVATE_HOST: "${{ PLOYZ_PRIVATE_DOMAIN }}",
  },
  hooks: [{ name: "before-starting/onlyoffice.sh", content: connect, mode: "0555" }],
});

export default template({
  id: "onlyoffice",
  version,
  requires: ["healthcheck_port"],
  appVersion: "10.0",
  name: "OnlyOffice Docs",
  description: "Edit Word, Excel and PowerPoint files together in the browser, a Google Docs alternative, with Nextcloud for files and sharing.",
  category: "productivity",
  icon: "onlyoffice",
  inputs: stack.inputs,
  services: [office, ...stack.services],
  volumes: stack.volumes,
  configs: stack.configs,
  groups: [group("OnlyOffice Docs", ["onlyoffice", ...stack.members])],
});
