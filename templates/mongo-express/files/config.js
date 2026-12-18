import http from 'node:http';
import configDefault from './config.default.js';

const connections = Object.keys(process.env)
  .filter((key) => /^DATABASE_URL_[A-Z0-9_]+$/.test(key))
  .sort()
  .flatMap((key) => {
    const match = /^mongodb(?:\+srv)?:\/\/[^/?]+(?:\/([^?]*))?/i.exec(process.env[key]);
    if (!match) {
      return [];
    }
    return [{
      ...configDefault.mongodb,
      connectionString: process.env[key],
      connectionName: key.slice('DATABASE_URL_'.length).toLowerCase(),
      admin: !match[1],
      connectionOptions: { maxPoolSize: 4 },
    }];
  });

if (connections.length === 0) {
  const hint = "<!doctype html><title>mongo-express</title><body style='font-family: sans-serif; max-width: 40em; margin: 4em auto'>"
    + "<h1>mongo-express</h1><p>No databases yet. On this service's <b>Variables</b> in Ployz, add <code>DATABASE_URL_&lt;NAME&gt;</code> set to a reference to your MongoDB database's URL, then deploy.</p>";
  http.createServer((req, res) => {
    if (req.url === configDefault.healthCheck.path) {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"status":"ok"}');
    } else {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(hint);
    }
  }).listen(configDefault.site.port, configDefault.site.host);
  console.log('No DATABASE_URL_<NAME> variables with a mongodb:// URL; serving the setup hint.');
  await new Promise(() => {});
}

configDefault.mongodb = connections;

export default {};
