import { group, hex, input, inputRef, postgres, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "etherpad" });

const app = service("etherpad", {
  image: "etherpad/etherpad:3",
  template: { id: "etherpad", version },
  healthcheck: { path: "/health", port: 9001, timeoutSeconds: 120 },
  public: {
    port: 9001,
    login: true,
    appAuthOff:
      "Etherpad's pads have no accounts: REQUIRE_AUTHENTICATION stays off, so anyone who can reach the address can create, read and edit any pad. The Ployz login decides who that is. Only /admin keeps Etherpad's own admin sign-in.",
  },
  env: {
    DB_TYPE: "postgres",
    DB_HOST: db.env.PGHOST,
    DB_PORT: db.env.PGPORT,
    DB_NAME: db.env.PGDATABASE,
    DB_USER: db.env.PGUSER,
    DB_PASS: db.env.PGPASSWORD,
    TRUST_PROXY: "true",
    PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
    SSO_ISSUER: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ADMIN_REDIRECT: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/admin/",
    USER_REDIRECT: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
    ADMIN_SECRET: hex(32),
    USER_SECRET: hex(32),
    SHOW_SETTINGS_IN_ADMIN_PAGE: "false",
    PRIVACY_PLUGIN_CATALOG: "false",
  },
});

export default template({
  id: "etherpad",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "3",
  name: "Etherpad",
  description: "A real-time collaborative text editor: everyone on a pad types together, with author colours, chat, revision history and a timeslider, backed by PostgreSQL.",
  category: "productivity",
  icon: "etherpad",
  services: [app, db.service],
  volumes: db.volumes,
  inputs: [
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "At least 12 characters. You sign in to Etherpad's admin page at /admin as admin with it.",
      minLength: 12,
    }),
  ],
  groups: [group("Etherpad", ["etherpad", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["etherpad", "collaborative editor", "real-time editing", "notes", "documents", "google docs alternative", "meeting notes", "wiki"],
  website: "https://etherpad.org",
  repository: "https://github.com/ether/etherpad",
  docs: "https://docs.etherpad.org",
  author: "getployz",
  primaryKeyword: "etherpad self hosted",
  secondaryKeywords: ["etherpad docker", "self host etherpad", "deploy etherpad", "etherpad postgres", "collaborative text editor self hosted", "google docs alternative self hosted"],
  title: "Self-host Etherpad, the real-time collaborative editor",
  summary: "Run Etherpad on your own server: pads your team writes in together, live, with author colours, chat and full history, in PostgreSQL behind your Ployz login.",
  about:
    "Etherpad is a web editor where everyone on a pad types into the same document at once and sees each other's changes letter by letter. Each author gets a colour, so you can tell who wrote what, a chat sits beside the text, and the timeslider replays the pad's whole history and lets you star revisions to come back to. Pads export to Word, PDF, HTML and plain text, and import from Word, HTML and text. There's no sign-up: a pad is just an address, and whoever opens it can write.\n\nIt suits meeting notes, agendas, shared drafts and quick team wikis, where getting everyone writing in seconds beats setting up a document suite. This template runs Etherpad's official image with its pads in PostgreSQL and no volume on the app, behind your Ployz login, so only people in your Ployz organization reach your pads. An admin page at `/admin`, behind a password you choose at install, lists and deletes pads.",
  replaces: [
    {
      name: "Google Workspace Business Starter",
      url: "https://workspace.google.com/pricing",
      price: "$7 per user a month billed yearly",
    },
    {
      name: "Notion Plus",
      url: "https://www.notion.com/pricing",
      price: "$10 per seat a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and has room for other apps beside Etherpad and its PostgreSQL.",
  },
  firstSteps: [
    "Open your Etherpad address, shown on the etherpad service in the Ployz dashboard, once the deploy finishes, and choose **Continue with Ployz**. Etherpad has no accounts of its own, so that's the only sign-in: its home page opens straight away.",
    "Choose **Generate random pad name** to open a new pad, or type a name and choose **Open pad by name**, and start writing. Open the people icon at the top right and enter your name, so others see who wrote what.",
    "Copy the pad's address and send it to a colleague in your Ployz organization. You both type in the same pad live, and each of you writes in your own colour. Use the chat at the bottom right to talk while you write, and the clock icon to replay the pad's history.",
    "To list or delete pads, open `/admin` on the same address and sign in as **admin** with the admin password you chose at install, then go to **Manage pads**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Etherpad free?",
      a: "Yes. Etherpad is open source under the Apache-2.0 license, with no paid edition, no user limit and no feature held back. You pay your hosting provider for the server.",
    },
    {
      q: "Who can open my pads?",
      a: "Only members of your Ployz organization, after **Continue with Ployz**. Etherpad has no user accounts: anyone who reaches it can create a pad, and anyone who knows a pad's name can read and edit it. So the template puts the Ployz login on its address. The login is set per domain: if you add a custom domain, turn on **Require Ployz login** on it before you deploy.",
    },
    {
      q: "Can I share a pad with someone outside my organization?",
      a: "Not while the Ployz login is on, because they can't get past it. You can export the pad with the **Import/Export** button and send the file, or turn off **Require Ployz login** on the etherpad service's domain. Without the login, anyone on the internet can make pads on your server and open any pad whose name they guess, so give pads long random names (**Generate random pad name** does) and keep the login on unless you need this.",
    },
    {
      q: "Where are my pads stored?",
      a: "In the template's PostgreSQL database, which keeps its data on a volume. The etherpad service itself has no volume, so it starts again cleanly on any deploy, and pads, their history and chat survive redeploys and updates.",
    },
    {
      q: "What is the admin password for?",
      a: "Etherpad's admin page at `/admin`. Sign in as **admin** with the password you chose at install to list, search and delete pads, send a message to everyone on every open pad, and read the server's version and status. Change the password from the etherpad service's variables in the dashboard and deploy. The template hides the admin page's settings editor and plugin catalogue: both change files inside the container, which a redeploy resets.",
    },
    {
      q: "Can I export pads to Word or PDF?",
      a: "Yes. The **Import/Export** button on each pad exports to Word (`.docx`), PDF, HTML, plain text and Etherpad's own format, and imports Word, HTML and text files. The official image converts these itself. Older formats such as ODT and RTF need LibreOffice, which the image doesn't include.",
    },
    {
      q: "Can I add Etherpad plugins?",
      a: "Not from the admin page: a plugin installed there lives inside the container and disappears on the next deploy, so the template turns the plugin catalogue off. Etherpad's documentation explains how to build an image with plugins (`ETHERPAD_PLUGINS`); you can then point the etherpad service at your image.",
    },
    {
      q: "How do I update Etherpad?",
      a: "The template follows the `3` image tag, so each deploy picks up the newest Etherpad 3.x release. Etherpad updates its tables in PostgreSQL itself when it starts, and your pads stay as they are.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the etherpad service in the dashboard, turn on **Require Ployz login** on it, point its DNS at your server and deploy. Etherpad reads its address when it starts, so the admin sign-in moves to the new domain with that deploy.",
    },
  ],
  pairsWith: ["drawio", "excalidraw", "onlyoffice", "nextcloud"],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 244,
    services: {
      etherpad: 203,
      postgres: 41,
    },
    diskMb: 13,
  },
};
