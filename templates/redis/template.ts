import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["redis", "cache", "queue", "database"],
  website: "https://redis.io",
  repository: "https://github.com/redis/redis",
  docs: "https://redis.io/docs/",
  author: "getployz",
};

import { redis, template } from "../../src/helpers.ts";

const db = redis("redis");

export default template({
  id: "redis",
  version: 1,
  appVersion: "8.2",
  name: "Redis",
  description: "In-memory data store with password auth, RDB persistence, and exported connection variables.",
  category: "database",
  icon: "redis",
  services: [db.service],
  volumes: [db.volume],
});
