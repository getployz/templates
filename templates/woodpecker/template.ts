import { config, group, hex, input, inputRef, ref, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const start = `set -eu
api="\${FORGE_URL%/}/api/v1"
auth="Authorization: token $FORGE_TOKEN"
host="\${WOODPECKER_HOST%/}"
state=/var/lib/woodpecker/forge-oauth
field() { sed -n "s/.*\\"$1\\":\\"\\([^\\"]*\\)\\".*/\\1/p"; }

app="" client="" secret="" saved_host="" owner=""
if [ -f "$state" ]; then . "$state"; fi
register=yes
if [ -n "$app" ] && [ "$saved_host" = "$host" ]; then
  register=""
  if ! check="$(wget -q -T 10 -O /dev/null --header "$auth" "$api/user/applications/oauth2/$app" 2>&1)"; then
    case "$check" in
      *" 404 "*) echo "The OAuth app Woodpecker registered is gone from $FORGE_URL, so it registers a new one"; register=yes ;;
      *) echo "Couldn't check the OAuth app on $FORGE_URL ($check), so Woodpecker starts with the one it saved" ;;
    esac
  fi
fi
if [ -n "$register" ]; then
  owner="$(wget -qO- --header "$auth" "$api/user" | field login)"
  if [ -z "$owner" ]; then echo "Couldn't read $api/user with the forge access token. Check the forge address and the token." >&2; exit 1; fi
  body="{\\"name\\":\\"Woodpecker CI ($host)\\",\\"redirect_uris\\":[\\"$host/authorize\\"],\\"confidential_client\\":true}"
  reply="$(wget -qO- --header "$auth" --header "Content-Type: application/json" --post-data "$body" "$api/user/applications/oauth2")"
  app="$(printf '%s' "$reply" | sed -n 's/.*"id":\\([0-9]*\\).*/\\1/p')"
  client="$(printf '%s' "$reply" | field client_id)"
  secret="$(printf '%s' "$reply" | field client_secret)"
  if [ -z "$client" ] || [ -z "$secret" ]; then echo "Couldn't register an OAuth app on $FORGE_URL" >&2; exit 1; fi
  umask 077
  printf "app='%s'\\nclient='%s'\\nsecret='%s'\\nsaved_host='%s'\\nowner='%s'\\n" "$app" "$client" "$secret" "$host" "$owner" > "$state.new"
  mv "$state.new" "$state"
  echo "Registered the OAuth app \\"Woodpecker CI ($host)\\" for $owner on $FORGE_URL"
else
  echo "Using the OAuth app Woodpecker registered on $FORGE_URL"
fi

case "$FORGE" in
  gitea) export WOODPECKER_GITEA=true WOODPECKER_GITEA_URL="$FORGE_URL" WOODPECKER_GITEA_CLIENT="$client" WOODPECKER_GITEA_SECRET="$secret" ;;
  *) export WOODPECKER_FORGEJO=true WOODPECKER_FORGEJO_URL="$FORGE_URL" WOODPECKER_FORGEJO_CLIENT="$client" WOODPECKER_FORGEJO_SECRET="$secret" ;;
esac
export WOODPECKER_ADMIN="\${WOODPECKER_ADMIN:-$owner}"
unset FORGE_TOKEN
exec /bin/woodpecker-server
`;

const server = service("woodpecker", {
  image: "woodpeckerci/woodpecker-server:v3-alpine",
  template: { id: "woodpecker", version },
  startCommand: ["sh", "/etc/woodpecker-start/start.sh"],
  replaceEntrypoint: true,
  healthcheck: { path: "/healthz", timeoutSeconds: 120 },
  public: { port: 8000 },
  env: {
    FORGE: inputRef("FORGE"),
    FORGE_URL: inputRef("FORGE_URL"),
    FORGE_TOKEN: inputRef("FORGE_TOKEN"),
    WOODPECKER_HOST: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    WOODPECKER_OPEN: "false",
    WOODPECKER_AGENT_SECRET: { value: hex(32), exported: true },
    WOODPECKER_GRPC_SECRET: hex(32),
  },
});

const agent = service("agent", {
  image: "woodpeckerci/woodpecker-agent:v3-alpine",
  startCommand: ["sh", "-c", "apk add --no-cache git git-lfs && exec /bin/woodpecker-agent"],
  replaceEntrypoint: true,
  healthcheck: { command: ["/bin/woodpecker-agent", "ping"], timeoutSeconds: 120 },
  env: {
    WOODPECKER_SERVER: "${{ woodpecker.PLOYZ_PRIVATE_DOMAIN }}:9000",
    WOODPECKER_AGENT_SECRET: ref("woodpecker", "WOODPECKER_AGENT_SECRET"),
    WOODPECKER_BACKEND: "local",
    WOODPECKER_MAX_WORKFLOWS: "2",
  },
});

export default template({
  id: "woodpecker",
  version,
  appVersion: "3",
  name: "Woodpecker CI",
  description: "A lightweight CI/CD engine for your Forgejo or Gitea: pipelines in a YAML file in each repository run on every push and pull request.",
  category: "development",
  icon: "woodpecker",
  inputs: [
    input.select("FORGE", {
      label: "Forge",
      hint: "The Git forge your repositories live on.",
      required: true,
      default: "forgejo",
      options: ["forgejo", "gitea"],
    }),
    input.string("FORGE_URL", {
      label: "Forge address",
      hint: "The https address of your Forgejo or Gitea, such as https://git.example.com, as you open it in the browser.",
      required: true,
    }),
    input.secret("FORGE_TOKEN", {
      label: "Forge access token",
      hint: "In your forge, open your avatar → Settings → Applications → New access token, set user to Read and write, and choose Generate token. Woodpecker uses it to register itself as an OAuth app, and your forge account becomes Woodpecker's admin.",
      minLength: 20,
    }),
  ],
  services: [server, agent],
  volumes: [volume("woodpecker-data", [{ service: "woodpecker", path: "/var/lib/woodpecker" }], { sizeGb: 5 })],
  configs: [config("woodpecker-start", [{ name: "start.sh", content: start }], [{ service: "woodpecker", path: "/etc/woodpecker-start" }])],
  groups: [group("Woodpecker CI", ["woodpecker", "agent"])],
});

export const meta: TemplateMeta = {
  tags: ["woodpecker", "ci", "cd", "continuous integration", "forgejo", "gitea", "drone alternative", "github actions alternative"],
  website: "https://woodpecker-ci.org",
  repository: "https://github.com/woodpecker-ci/woodpecker",
  docs: "https://woodpecker-ci.org/docs/intro",
  author: "getployz",
  primaryKeyword: "woodpecker ci docker",
  secondaryKeywords: [
    "self host woodpecker ci",
    "woodpecker ci forgejo",
    "woodpecker ci gitea",
    "woodpecker ci docker compose",
    "drone ci alternative",
    "self hosted ci cd",
  ],
  title: "Self-host Woodpecker CI with Docker for Forgejo and Gitea",
  summary: "Run Woodpecker CI beside your Forgejo or Gitea on a server you rent: pipelines from a YAML file in each repository, run on every push and pull request.",
  about:
    "Woodpecker is a small, fast CI/CD engine. Put a `.woodpecker.yaml` file in a repository and Woodpecker runs its steps on every push, pull request, tag or schedule, shows the logs live, and reports the result back to the commit in your forge. It started in 2019 as a community fork of Drone CI, when Drone stopped being open source, and is run by its community under the Apache 2.0 license.\n\nThis template runs the Woodpecker server and one agent, connected to the Forgejo or Gitea you already have. At install you give it your forge's address and an access token; on its first start Woodpecker registers itself in your forge as an OAuth app, so you sign in with your forge account, with no app to set up by hand. You become Woodpecker's admin.\n\nThe agent runs pipeline steps directly inside its own container, with Woodpecker's local backend, because Ployz doesn't give containers a Docker socket. Steps run shell commands on Alpine Linux and install what they need with `apk`; per-step container images and services don't apply. That suits building, testing and deploying your own projects, not running pipelines from people you don't trust.",
  replaces: [
    {
      name: "GitHub Actions",
      url: "https://docs.github.com/en/billing/reference/actions-runner-pricing",
      price: "$0.006 a minute for a Linux runner past the free minutes",
    },
    {
      name: "CircleCI Performance",
      url: "https://circleci.com/pricing/",
      price: "From $15 a month",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. The server and agent use about 100 MB of memory at rest; your builds need the rest.",
  },
  firstSteps: [
    "Open your Woodpecker address, shown on the woodpecker service in the dashboard, once the deploy finishes.",
    "Choose **Sign in to Woodpecker with** your forge's address, then **Authorize Application** on your forge's page. You're back in Woodpecker as its admin.",
    "Choose **Add repository**, then **Enable** next to a repository. Woodpecker adds a webhook to it in your forge.",
    "Add a `.woodpecker.yaml` file to that repository with a step such as `steps: [{ name: hello, image: sh, commands: [\"echo hello\"] }]` and push. The pipeline shows up in Woodpecker, with its log, and the result appears on the commit in your forge.",
  ],
  faqs: [
    {
      q: "Is self-hosted Woodpecker CI free?",
      a: "Yes. Woodpecker is open source under the Apache 2.0 license, with no paid edition and no limit on users, repositories or build minutes. You pay only for the server.",
    },
    {
      q: "Which forges does this work with?",
      a: "Forgejo and Gitea, picked under **Forge** at install. Run either one on Ployz with its own template, or point Woodpecker at one you already have, such as Codeberg. Woodpecker also supports GitHub, GitLab and Bitbucket, but this template only sets up Forgejo and Gitea, because it registers its OAuth app through their API.",
    },
    {
      q: "What does the forge access token do?",
      a: "On its first start Woodpecker uses it to look up your forge username, which becomes Woodpecker's admin, and to create an OAuth app named **Woodpecker CI** under your forge account's **Settings** → **Applications**. Sign-in then goes through that app, whose ID and secret Woodpecker saves on its volume. The token needs only **user** set to **Read and write**. Woodpecker needs it again only to register a new app: when the app is deleted in your forge, or Woodpecker gets a new address. If the token is revoked or your forge is down, Woodpecker still starts with the app it saved.",
    },
    {
      q: "Why don't my steps run in their own container image?",
      a: "Woodpecker usually runs each step in the Docker image it names, which needs a Docker socket on the agent. Ployz doesn't give containers one, so this template's agent uses Woodpecker's local backend: every step is a shell script run inside the agent's Alpine Linux container, and `image:` names the shell, such as `sh`. Install tools in a step with `apk add --no-cache nodejs npm`; they stay until the agent is redeployed. Pipeline `services:` aren't supported. Run databases your tests need as their own services in Ployz.",
    },
    {
      q: "Is it safe to run pipelines from other people?",
      a: "Not with this setup. Steps run without isolation inside the agent, so a pipeline can read the agent's secret and the files of other pipelines running on it. Enable only repositories whose code you trust. Woodpecker asks you to approve pipelines from forks before they run; keep that on.",
    },
    {
      q: "Who can sign in?",
      a: "Only you at first: registration is off, and your forge account is the admin. Add people in Woodpecker under **Settings** (the gear at the top) → **Users**, using their forge usernames, and they sign in through your forge as you do. To let every forge user sign in, set the variable `WOODPECKER_OPEN` to `true` on the woodpecker service and deploy.",
    },
    {
      q: "Can I run more builds at once?",
      a: "The agent runs two workflows at a time. Raise `WOODPECKER_MAX_WORKFLOWS` on the agent service, or raise its replicas in the dashboard to spread builds over more agents and Servers. Each replica registers as its own agent under **Settings** (the gear) → **Agents**. After a redeploy, the old agents stay listed as offline until you delete them there.",
    },
    {
      q: "Where does Woodpecker keep its data?",
      a: "Repositories, pipelines, logs, secrets and users are in a SQLite database on the `woodpecker-data` volume, with the OAuth app's ID and secret. The agent keeps nothing; its builds run in temporary folders that are deleted when they finish.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the woodpecker service in the dashboard and deploy. `WOODPECKER_HOST` follows it, and on its next start Woodpecker registers a new OAuth app for the new address. Repositories you enabled keep their webhooks on the old address, so open each repository's settings in Woodpecker, go to **Actions** and choose **Repair repository**. Keep the old OAuth app in your forge until everyone has signed in again: deleting it revokes the forge access Woodpecker holds for each user.",
    },
    {
      q: "How do updates work?",
      a: "Both services run Woodpecker's `v3-alpine` tag, so each deploy gets the newest 3.x release. Woodpecker migrates its database on start. Version 4, when it comes, is a change of image tag on both services.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-18",
  pairsWith: ["forgejo", "gitea", "verdaccio"],
};
