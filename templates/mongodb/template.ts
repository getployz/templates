import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["mongodb", "nosql", "document", "database"],
  website: "https://www.mongodb.com",
  repository: "https://github.com/mongodb/mongo",
  docs: "https://www.mongodb.com/docs/",
  author: "getployz",
};

import { mongodb, template } from "../../src/helpers.ts";

const db = mongodb("mongodb");

export default template({
  id: "mongodb",
  version: 1,
  appVersion: "8.0",
  name: "MongoDB",
  description: "A document database for apps that store flexible JSON-like data.",
  category: "database",
  icon: "mongodb",
  services: [db.service],
  volumes: [db.volume],
});
