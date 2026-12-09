import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as { ployz: string };
const out = join(root, "src", "template-spec.d.ts");

// PLOYZ_CHECKOUT reads a local ployz checkout instead, to try a type change before it's pushed.
const local = process.env.PLOYZ_CHECKOUT;
const text = local
  ? await readFile(join(local, "templates", "template-spec.d.ts"), "utf8")
  : await (async () => {
      const url = `https://raw.githubusercontent.com/getployz/ployz/${pkg.ployz}/templates/template-spec.d.ts`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Can't fetch ployz's template types from ${url}: HTTP ${response.status}`);
      }
      return response.text();
    })();
await writeFile(out, text, "utf8");
console.log(`Wrote src/template-spec.d.ts from ${local ?? `getployz/ployz@${pkg.ployz}`}.`);
