const { writeFileSync } = require("node:fs");

const databases = [];
for (const [key, value] of Object.entries(process.env).sort(([a], [b]) => a.localeCompare(b))) {
  const match = /^DATABASE_URL_([A-Z0-9_]+)$/.exec(key);
  if (!match || !value) continue;
  let url;
  try {
    url = new URL(value);
  } catch {
    console.warn(`${key} is not a URL, skipped`);
    continue;
  }
  if (url.protocol !== "redis:" && url.protocol !== "rediss:") {
    console.warn(`${key} is not a redis:// or rediss:// URL, skipped`);
    continue;
  }
  const name = match[1].toLowerCase();
  const db = Number.parseInt(url.pathname.slice(1), 10);
  databases.push({
    id: `ployz-${name}`,
    name,
    host: url.hostname.replace(/^\[(.*)\]$/, "$1"),
    port: Number.parseInt(url.port, 10) || 6379,
    db: Number.isNaN(db) ? 0 : db,
    username: url.username ? decodeURIComponent(url.username) : null,
    password: url.password ? decodeURIComponent(url.password) : null,
    tls: url.protocol === "rediss:",
  });
}

writeFileSync(process.env.RI_PRE_SETUP_DATABASES_PATH, JSON.stringify(databases));
console.log(`Redis Insight: ${databases.length} database(s) from DATABASE_URL_ variables: ${databases.map((d) => d.name).join(", ") || "none"}`);
