import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Installs every template in dist/ with ployz-store's own validator and planner, at the ployz commit named in
 * package.json, so a template ployz would refuse fails here with ployz's message. Needs cargo and a built dist/.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as { ployz: string };
const dist = join(root, "dist");

function run(command: string, args: string[], cwd: string): void {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (!existsSync(join(dist, "index.json"))) {
  throw new Error("dist/index.json is missing. Run pnpm build first.");
}

// PLOYZ_CHECKOUT uses a local ployz checkout as it stands, to try a ployz change before it's pushed.
let checkout = process.env.PLOYZ_CHECKOUT;
if (checkout === undefined) {
  checkout = join(root, ".ployz", pkg.ployz);
  if (!existsSync(join(checkout, "core"))) {
    await mkdir(checkout, { recursive: true });
    run("git", ["init", "-q"], checkout);
    run("git", ["fetch", "-q", "--depth=1", "https://github.com/getployz/ployz.git", pkg.ployz], checkout);
    run("git", ["checkout", "-q", "FETCH_HEAD"], checkout);
  }
}

run(
  "cargo",
  ["run", "--quiet", "--locked", "-p", "ployz-store", "--example", "check_template_catalog", "--", dist],
  join(resolve(checkout), "core"),
);
