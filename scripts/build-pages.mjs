import { spawnSync } from "node:child_process";
import { cp, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const basePath = process.env.BASE_PATH ?? "/chesslab";

const run = (command, args) => {
  const { status } = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, STATIC_SITE: "1", BASE_PATH: basePath },
  });
  if (status !== 0) process.exit(status ?? 1);
};

await rm(join(root, "out"), { recursive: true, force: true });
run(process.execPath, ["scripts/copy-engine.mjs"]);
run(process.execPath, ["node_modules/next/dist/bin/next", "build"]);
for (const file of ["isolation.js", "isolation-worker.js"]) {
  await cp(join(root, "scripts", "pages", file), join(root, "out", file));
}
await writeFile(join(root, "out", ".nojekyll"), "");
console.log(`out/ built for base path "${basePath || "/"}"`);
