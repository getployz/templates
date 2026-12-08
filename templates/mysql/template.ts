import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["mysql", "sql", "database"],
  website: "https://www.mysql.com",
  repository: "https://github.com/mysql/mysql-server",
  docs: "https://dev.mysql.com/doc/",
  author: "getployz",
};

import { mysql, template } from "../../src/helpers.ts";

const db = mysql("mysql");

export default template({
  id: "mysql",
  version: 1,
  appVersion: "9.4",
  name: "MySQL",
  description: "Relational database with persistent volume and exported connection variables.",
  category: "database",
  icon: "mysql",
  services: [db.service],
  volumes: [db.volume],
});
