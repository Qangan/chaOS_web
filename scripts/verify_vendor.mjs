import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lock = JSON.parse(await readFile(path.join(root, "web/vendor-lock.json"), "utf8"));
for (const [name, expected] of Object.entries(lock.sha256)) {
  const bytes = await readFile(path.join(root, name));
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== expected) throw new Error(`${name}: SHA-256 mismatch`);
  console.log(`${name}: OK`);
}
