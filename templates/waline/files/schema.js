const { readFileSync } = require("node:fs");
const { Client } = require("/app/node_modules/pg");

const client = new Client({
  host: process.env.PG_HOST,
  port: Number(process.env.PG_PORT),
  database: process.env.PG_DB,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
});

(async () => {
  await client.connect();
  await client.query(readFileSync(`${__dirname}/schema.sql`, "utf8"));
  await client.end();
  console.log("Waline tables are ready");
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
