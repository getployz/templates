const { readFileSync } = require("node:fs");
const { Client } = require(require.resolve("pg", { paths: ["/app"] }));

const client = new Client({ connectionString: process.env.NUQ_DATABASE_URL });
client
  .connect()
  .then(() => client.query(readFileSync("/etc/firecrawl/nuq.sql", "utf8")))
  .then(() => client.end())
  .then(() => console.log("The NuQ queue schema is up to date."))
  .catch((error) => {
    console.error(`Couldn't apply the NuQ queue schema: ${error.message}`);
    process.exit(1);
  });
