import { config, group, input, inputRef, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const settings = `storage: /verdaccio/storage/data
plugins: /verdaccio/plugins

web:
  title: Verdaccio

auth:
  htpasswd:
    file: /verdaccio/storage/htpasswd
    # How many accounts npm adduser may create. The admin from the install form is the first.
    max_users: 1

uplinks:
  npmjs:
    url: https://registry.npmjs.org/

packages:
  '@*/*':
    access: $authenticated
    publish: $authenticated
    unpublish: $authenticated
    proxy: npmjs
  '**':
    access: $authenticated
    publish: $authenticated
    unpublish: $authenticated
    proxy: npmjs

server:
  keepAliveTimeout: 60
  hidePingLogs: true

middlewares:
  audit:
    enabled: true

log:
  type: stdout
  format: pretty
  level: http
`;

const addAdmin = `const fs = require("fs");
const path = require("path");
const verdaccio = "/usr/local/lib/node_modules/verdaccio";
const htpasswd = path.dirname(require.resolve("verdaccio-htpasswd", { paths: [verdaccio] }));
const bcrypt = require(require.resolve("bcryptjs", { paths: [htpasswd, verdaccio] }));
const file = "/verdaccio/storage/htpasswd";
const user = process.env.VERDACCIO_ADMIN_USERNAME;
const lines = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\\n").filter(Boolean) : [];
if (lines.some((line) => line.split(":")[0] === user)) {
  console.log(\`Verdaccio already has the user \${user}\`);
  process.exit(0);
}
lines.push(\`\${user}:\${bcrypt.hashSync(process.env.VERDACCIO_ADMIN_PASSWORD, 10)}:autocreated \${new Date().toISOString()}\`);
fs.writeFileSync(file, lines.join("\\n") + "\\n", { mode: 0o600 });
console.log(\`Created the Verdaccio user \${user}\`);
`;

const app = service("verdaccio", {
  image: "verdaccio/verdaccio:7",
  template: { id: "verdaccio", version },
  preDeployCommand: ["node", "/verdaccio/conf/add-admin.js"],
  healthcheck: { path: "/-/ping", timeoutSeconds: 60 },
  public: { port: 4873 },
  env: {
    VERDACCIO_PUBLIC_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    VERDACCIO_ADMIN_USERNAME: inputRef("ADMIN_USERNAME"),
    VERDACCIO_ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "verdaccio",
  version,
  appVersion: "7",
  name: "Verdaccio",
  description: "A private npm registry: publish your own packages and cache the public npm registry, behind your own accounts.",
  category: "development",
  icon: "verdaccio",
  inputs: [
    input.string("ADMIN_USERNAME", {
      label: "Username",
      hint: "Your npm login for the registry. Lowercase letters, numbers, dots, dashes and underscores.",
      required: true,
      default: "owner",
      pattern: "[a-z0-9][a-z0-9._-]*",
      maxLength: 64,
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Password",
      hint: "At least 12 characters. You give it to npm login, so save it in your password manager.",
      minLength: 12,
    }),
  ],
  services: [app],
  volumes: [volume("verdaccio-data", [{ service: "verdaccio", path: "/verdaccio/storage" }], { sizeGb: 10 })],
  configs: [
    config(
      "settings",
      [
        { name: "config.yaml", content: settings },
        { name: "add-admin.js", content: addAdmin },
      ],
      [{ service: "verdaccio", path: "/verdaccio/conf" }],
    ),
  ],
  groups: [group("Verdaccio", ["verdaccio"])],
});

export const meta: TemplateMeta = {
  tags: ["verdaccio", "npm", "npm registry", "private registry", "javascript", "node", "package registry"],
  website: "https://verdaccio.org",
  repository: "https://github.com/verdaccio/verdaccio",
  docs: "https://verdaccio.org/docs/what-is-verdaccio",
  author: "getployz",
  primaryKeyword: "verdaccio docker",
  secondaryKeywords: [
    "self hosted npm registry",
    "private npm registry",
    "verdaccio docker compose",
    "self host verdaccio",
    "npm proxy cache",
    "npm private packages",
  ],
  title: "Self-host Verdaccio with Docker, a private npm registry",
  summary: "Run Verdaccio on a server you rent: publish private npm packages, cache the public registry, and sign in with your own npm login.",
  about:
    "Verdaccio is a lightweight private npm registry. Publish your own packages to it with `npm publish`, install them with npm, pnpm, Yarn or Bun as you would from npmjs.com, and let it fetch and cache every public package you install through it, so builds keep working when the public registry is slow or a package disappears. Its web page lists your packages with their readmes and versions.\n\nThis template runs Verdaccio's official image with packages on a volume and an HTTPS address. The deploy creates your account from the username and password you choose at install, and the registry is private: nobody can install, publish or browse without signing in, and nobody can sign up.",
  replaces: [
    {
      name: "npm Teams",
      url: "https://www.npmjs.com/products",
      price: "$7 per user a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Verdaccio uses about 100 MB of memory, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your Verdaccio address, shown on the verdaccio service in the dashboard, once the deploy finishes. Choose **Login** and sign in with the username and password you chose at install.",
    "On your computer, run `npm login --registry https://<your Verdaccio address>/` with the same username and password.",
    "Point npm at it with `npm config set registry https://<your Verdaccio address>/`. Installs now come through Verdaccio, which caches each public package it fetches.",
    "In a package of your own, run `npm publish`. Reload the Verdaccio page and your package is listed, with its readme and versions.",
  ],
  faqs: [
    {
      q: "Is self-hosted Verdaccio free?",
      a: "Yes. Verdaccio is open source under the MIT license, with no paid edition and no limit on packages or users. You pay only for the server.",
    },
    {
      q: "Who can use my registry?",
      a: "Only people with an account. Installing, publishing and the web page all need you to sign in, and the template allows one account, yours. Verdaccio keeps its own accounts and npm signs in with them, so there's no Ployz login in front of it.",
    },
    {
      q: "How do I add teammates or a CI account?",
      a: "Verdaccio lets people create their own account with `npm adduser` until it has `max_users` accounts. Open the `verdaccio-settings` config on the verdaccio service in the dashboard, raise `max_users` in `config.yaml` to the number of accounts you want, and deploy. Each teammate then runs `npm adduser --registry https://<your Verdaccio address>/`. Set it back once everyone has signed up, so nobody else can.",
    },
    {
      q: "How does a CI job install private packages?",
      a: "Give it a token. After `npm login`, your `~/.npmrc` holds a line like `//<your Verdaccio address>/:_authToken=…`. Put that token in your CI's secrets and write the same line into the job's `.npmrc`, along with `registry=https://<your Verdaccio address>/`. Better still, make the job its own account (see above) so you can change its password without touching yours.",
    },
    {
      q: "Can I keep using npmjs.com packages?",
      a: "Yes. Every package you don't publish yourself is fetched from registry.npmjs.org the first time someone installs it, then served from Verdaccio's cache on the `verdaccio-data` volume. To use Verdaccio only for your own scope, leave the default registry alone and set `@yourscope:registry=https://<your Verdaccio address>/` in `.npmrc`.",
    },
    {
      q: "Can someone publish a package with the same name as a public one?",
      a: "Anyone with an account can publish any name that isn't taken in Verdaccio. Once a public package is cached, its name is taken by the cached copy, and a publish to it is refused unless your account owns it. To keep your private packages from ever mixing with public ones, publish them under your own scope, such as `@yourcompany/`.",
    },
    {
      q: "I forgot my password. How do I get back in?",
      a: "Verdaccio has no email reset. While npm is still signed in, `npm profile set password` changes it. If you're locked out, set `VERDACCIO_ADMIN_USERNAME` to a new name and `VERDACCIO_ADMIN_PASSWORD` to a new password on the verdaccio service in the dashboard and deploy: the deploy adds that account, and your packages stay where they are. Changing only the password does nothing, because the deploy never touches an account that already exists.",
    },
    {
      q: "Where does Verdaccio keep my packages?",
      a: "Published packages, cached packages and the account file are on the `verdaccio-data` volume, which starts at 10 GB. Resize it in the dashboard as the cache grows.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the verdaccio service in the dashboard and deploy. `VERDACCIO_PUBLIC_URL` follows the first domain on the service, so tarball links in package metadata use it. Run `npm login` again for the new address.",
    },
    {
      q: "How do updates work?",
      a: "The verdaccio service runs the `7` tag, so each deploy gets the newest 7.x release. Version 8, when it comes, is a change of image tag.",
    },
  ],
  license: "MIT",
  verified: "2026-12-18",
  pairsWith: ["woodpecker", "forgejo", "gitea"],
};
