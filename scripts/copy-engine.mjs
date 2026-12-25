import { constants } from "node:fs";
import { copyFile, mkdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "node_modules", "stockfish", "bin");
const target = join(root, "public", "engine");
const files = ["stockfish-19-lite-single", "stockfish-19-lite", "stockfish-19"]
  .flatMap((name) => [`${name}.js`, `${name}.wasm`]);

const sizeOf = (path) =>
  stat(path).then(
    (info) => info.size,
    () => -1,
  );

await mkdir(target, { recursive: true });

const copies = [
  ...files.map((file) => [join(source, file), file]),
  [join(source, "..", "Copying.txt"), "COPYING.txt"],
];

for (const [from, file] of copies) {
  const to = join(target, file);
  if ((await sizeOf(from)) !== (await sizeOf(to))) {
    await copyFile(from, to, constants.COPYFILE_FICLONE);
    console.log(`copied ${file}`);
  }
}
