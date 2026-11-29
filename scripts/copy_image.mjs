import { copyFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const image = path.join(root, "boot.img");
const target = path.join(root, "web", "boot.img");
if ((await stat(image)).size !== 1440 * 1024) {
  throw new Error("boot.img must be a 1.44 MiB floppy image");
}
await copyFile(image, target);
console.log(`Copied ${image} to ${target}`);
