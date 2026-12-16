import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["calcom", "scheduling", "booking", "calendar", "appointments", "calendly-alternative", "postgres"],
  website: "https://cal.com",
  repository: "https://github.com/calcom/cal.com",
  docs: "https://cal.com/docs/self-hosting/docker",
  author: "getployz",
  primaryKeyword: "cal.com self hosted",
  secondaryKeywords: [
    "self host cal.com",
    "cal.com docker",
    "open source scheduling",
    "calendly alternative self hosted",
    "open source booking system",
  ],
  title: "Self-host Cal.com, the open-source scheduling app",
  summary: "Run Cal.com on PostgreSQL on a server you rent: booking pages, event types and availability for yourself, with no per-seat bill.",
  about: "Cal.com is an open-source scheduling app in the spirit of Calendly. You set your working hours, create event types such as a 30-minute call, and share a booking page where people pick a free time. Cal.com checks your connected calendars for conflicts, adds the meeting to them and can put a video link in the invite.\n\nIt suits someone who wants their booking page and their bookings on a server they own. This template runs the Cal.com web app on PostgreSQL, and the app service keeps nothing on disk.",
  replaces: [
    {
      name: "Calendly Standard",
      url: "https://calendly.com/pricing",
      price: "$10 per seat a month billed yearly",
    },
    {
      name: "Cal.com Teams",
      url: "https://cal.com/pricing",
      price: "$12 per user a month billed yearly",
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
    "Open your Cal.com address, shown on the calcom service in the Ployz dashboard. The first start sets up the database and takes a couple of minutes.",
    "Cal.com opens on its setup page. Enter a username, your full name, your email and a password of at least 15 characters with upper and lower case letters and a number, then choose **Next**. This account is the instance admin, so do it right after the deploy.",
    "Keep the free **AGPLv3 license** and choose **Skip step**, turn on any apps you want and choose **Finish**. Cal.com signs you in: pick **For personal use**, check your name and username, and skip connecting a calendar for now.",
    "Open **Event types**, choose **New**, give the event a title and a length, then **Continue**. Choose **View public page**, open the event, pick a day and a time, fill in a name and email and choose **Confirm**. The booking shows under **Bookings**.",
  ],
  faqs: [
    {
      q: "Is self-hosted Cal.com free?",
      a: "Yes. The core of Cal.com is open source under the AGPLv3, and an individual's scheduling, event types, booking pages, calendar connections and webhooks work without paying Cal.com. Team features such as round-robin, routing forms, insights, workflows and SSO need a commercial license from Cal.com. Your hosting provider bills you for the server.",
    },
    {
      q: "Who can open my Cal.com?",
      a: "Anyone with the address reaches Cal.com's own sign-in and your public booking pages, which is the point: people book you there. Cal.com keeps its own accounts, so there's no Ployz login in front of it. The first account, made on the setup page, is the admin. Cal.com also lets visitors sign up for their own accounts at `/signup`. To stop that, add `NEXT_PUBLIC_DISABLE_SIGNUP=true` to the calcom service and deploy.",
    },
    {
      q: "Where does Cal.com keep my data?",
      a: "Users, event types, availability, bookings and connected-calendar tokens live in the PostgreSQL service. The calcom service keeps nothing on disk. The template generates `NEXTAUTH_SECRET`, which signs sign-in sessions, and `CALENDSO_ENCRYPTION_KEY`, which encrypts calendar and app credentials in the database. Keep both: a new encryption key can't read the credentials saved with the old one.",
    },
    {
      q: "Why don't booking confirmation or password reset emails arrive?",
      a: "The template doesn't set up email, so Cal.com can't send confirmations, reminders or reset links; bookings still go through and show under **Bookings**. To send them, add `EMAIL_SERVER_HOST`, `EMAIL_SERVER_PORT`, `EMAIL_SERVER_USER`, a Sealed `EMAIL_SERVER_PASSWORD`, `EMAIL_FROM` and `EMAIL_FROM_NAME` to the calcom service, then deploy.",
    },
    {
      q: "How do I connect Google Calendar or Outlook?",
      a: "Register an OAuth app with Google or Microsoft, set its redirect URL to your Cal.com address followed by `/api/integrations/googlecalendar/callback` (or `/api/integrations/office365calendar/callback` for Outlook), add the variables Cal.com's [self-hosting guide](https://cal.com/docs/self-hosting/apps/install-apps/introduction) lists to the calcom service, then deploy and turn the app on from **Settings → Admin → Apps**. CalDAV calendars such as Fastmail, Nextcloud and iCloud connect from **Apps** with no extra setup.",
    },
    {
      q: "Which version of Cal.com does this run?",
      a: "Cal.com's official image, `calcom/cal.com`, on its newest release, v6.2.0 from March 2026. Cal.com publishes only full version tags and hasn't published a newer image since; its open-source community edition, Cal.diy, publishes no image yet. The template moves to a newer release when one is published.",
    },
    {
      q: "Why does Cal.com say I need to change my password to get admin access?",
      a: "Cal.com gives the admin account its admin pages, such as **Settings → Admin**, only once it has a password of at least 15 characters and two-factor authentication. Turn on two-factor authentication under **Settings → Security**, sign out and sign back in. Your event types and bookings work without it.",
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

import { group, base64, postgres, service, template } from "../../src/helpers.ts";

const db = postgres("postgres", { database: "calcom" });
const webappUrl = "https://${{ PLOYZ_PUBLIC_DOMAIN }}";

const app = service("calcom", {
  image: "calcom/cal.com:v6.2.0",
  template: { id: "calcom", version: 3 },
  healthcheck: { path: "/api/version", port: 3000, timeoutSeconds: 300 },
  public: { port: 3000 },
  env: {
    DATABASE_URL: db.env.DATABASE_URL,
    DATABASE_DIRECT_URL: db.env.DATABASE_URL,
    DATABASE_HOST: `${db.env.PGHOST}:${db.env.PGPORT}`,
    NEXT_PUBLIC_WEBAPP_URL: webappUrl,
    NEXT_PUBLIC_WEBSITE_URL: webappUrl,
    NEXTAUTH_URL: webappUrl,
    NEXTAUTH_SECRET: base64(33),
    CALENDSO_ENCRYPTION_KEY: base64(24),
    CALCOM_TELEMETRY_DISABLED: "1",
  },
});

export default template({
  id: "calcom",
  version: 3,
  requires: ["healthcheck_port"],
  appVersion: "6.2",
  name: "Cal.com",
  description: "Open-source scheduling with booking pages, event types and calendar sync, on PostgreSQL.",
  category: "productivity",
  icon: "calcom",
  services: [app, db.service],
  volumes: db.volumes,
  groups: [group("Cal.com", ["calcom", "postgres"])],
});
