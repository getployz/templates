import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["mongodb", "nosql", "document", "database"],
  website: "https://www.mongodb.com",
  repository: "https://github.com/mongodb/mongo",
  docs: "https://www.mongodb.com/docs/",
  author: "getployz",
  primaryKeyword: "mongodb hosting",
  secondaryKeywords: [
    "host mongodb",
    "mongodb docker",
    "self hosted mongodb",
    "deploy mongodb",
  ],
  title: "Host MongoDB on your own server",
  summary: "Run MongoDB 9.0, 8.0 or 7.0 on a server you rent, with sign-in turned on, a generated password and a volume for your data. No cluster bill.",
  about: "MongoDB is a document database. It stores records as flexible, JSON-like documents, so your app can change their shape without a migration.\n\nHosting it yourself suits you when a dedicated Atlas cluster costs more than your whole server. This template runs MongoDB 9.0 by default, or 8.0 or 7.0, with sign-in required, a generated root password and its data on a volume. It has no public address, so only your own services can reach it.",
  replaces: [
    {
      name: "MongoDB Atlas Flex",
      url: "https://www.mongodb.com/pricing",
      price: "Up to $30 a month",
    },
    {
      name: "MongoDB Atlas Dedicated",
      url: "https://www.mongodb.com/pricing",
      price: "From $56.94 a month",
    },
    {
      name: "DigitalOcean Managed MongoDB",
      url: "https://www.digitalocean.com/pricing/managed-databases",
      price: "$15.23 a month for 1 GiB memory",
    },
  ],
  minServer: {
    memoryGb: 2,
    diskGb: 30,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026.",
  },
  firstSteps: [
    "In the app that uses it, add a variable such as `MONGO_URL` with the value `${{ mongodb.MONGO_URL }}`. `MONGOHOST`, `MONGOPORT`, `MONGOUSER` and `MONGOPASSWORD` are there too. See [Connect your app](/docs/services/databases#connect-your-app).",
    "Deploy your app. Ployz starts MongoDB first.",
    "To reach it from your laptop, run `ployz service port-forward mongodb 27017:27017`.",
  ],
  faqs: [
    {
      q: "How does my app connect to MongoDB?",
      a: "Give your app a variable whose value is `${{ mongodb.MONGO_URL }}`. It includes the user and password and points at MongoDB's private address.",
    },
    {
      q: "Is sign-in turned on?",
      a: "Yes. The template creates a root user with a generated password, so MongoDB refuses connections without it.",
    },
    {
      q: "Can I reach MongoDB from the internet?",
      a: "No. It has no public address. Your services reach it over the private network, and you reach it from your laptop with `ployz service port-forward`.",
    },
    {
      q: "How do I back up MongoDB?",
      a: "Run `mongodump` through `ployz exec` and keep the archive off your servers. [Back up a database](/docs/services/databases#back-up-a-database) has the command.",
    },
    {
      q: "Can I move to another version of MongoDB later?",
      a: "Pick the version when you install; the newest one is the default. Changing the version of a running database isn't a setting you flip: MongoDB upgrades data one major version at a time and doesn't move back once the new version's features are on. Dump the data, install the version you want next to it, and restore the dump there.",
    },
  ],
  license: "SSPL-1.0",
  licenseNote: "MongoDB's Server Side Public License is source-available, not OSI open source.",
  verified: "2026-12-16",
  pairsWith: [
    "redis",
    "postgres",
    "n8n",
    "mongo-express",
  ],
};

import { mongodb, template, trackVariants } from "../../src/helpers.ts";

export default trackVariants("mongodb", (version) => {
  const db = mongodb("mongodb", { version });
  return template({
    id: "mongodb",
    version: 6,
    appVersion: version,
    name: "MongoDB",
    description: "A document database for apps that store flexible JSON-like data.",
    kind: "database",
    category: "database",
    icon: "mongodb",
    services: [db.service],
    volumes: db.volumes,
  });
});
