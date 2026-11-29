import { copyFile, readFile, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const image = path.join(root, "boot.img");
const web = path.join(root, "web");
const target = path.join(web, "boot.img");
if ((await stat(image)).size !== 1440 * 1024) {
  throw new Error("boot.img must be a 1.44 MiB floppy image");
}
await copyFile(image, target);
const hash = createHash("sha256");
for (const name of ["boot.img", "app.js", "styles.css", "coi-serviceworker.js", "vendor-lock.json", "index.template.html"]) {
  hash.update(await readFile(path.join(web, name)));
}
const revision = hash.digest("hex").slice(0, 16);
const template = await readFile(path.join(web, "index.template.html"), "utf8");
if (!template.includes("__BUILD_ID__")) throw new Error("index template has no build ID placeholder");
await writeFile(path.join(web, "index.html"), template.replaceAll("__BUILD_ID__", revision));
console.log(`Prepared web image and asset revision ${revision}`);
