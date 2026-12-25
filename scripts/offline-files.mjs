import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const SKIPPED = /^(404|_not-found)\b|^(\.nojekyll|offline\.json|worker\.js)$/;
const FULL_ENGINE = /^engine\/stockfish-19\.(js|wasm)$/;
const OPENING = /^openings\/[^/]+\//;
const OPENING_PAGE = /^openings\/[^/]+\/index\.(html|txt)$/;

const digest = (parts) => {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest("hex").slice(0, 12);
};

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, process.argv[2] ?? "out");
const basePath = process.env.BASE_PATH ?? "/chesslab";
const scope = `${basePath}/`;
const entries = await readdir(out, { recursive: true, withFileTypes: true });
const names = entries
  .filter((entry) => entry.isFile())
  .map((entry) =>
    relative(out, join(entry.parentPath, entry.name)).split(sep).join("/"),
  )
  .filter((name) => !SKIPPED.test(name))
  .sort();

const contents = new Map();
for (const name of names) contents.set(name, await readFile(join(out, name)));
const fingerprint = (list) =>
  digest(list.flatMap((name) => [name, contents.get(name)]));
const toPath = (name) =>
  encodeURI(scope + name.replace(/(^|\/)index\.html$/, "$1"));

const engineFiles = names.filter((name) => name.startsWith("engine/"));
const siteFiles = names.filter((name) => !name.startsWith("engine/"));
const openings = siteFiles.filter((name) => OPENING_PAGE.test(name));
const core = siteFiles.filter((name) => !OPENING.test(name));
const version = fingerprint(siteFiles);

const build = {
  version,
  engineVersion: fingerprint(engineFiles),
  scope,
  core: [...core.map(toPath), `${scope}offline.json`],
  engine: engineFiles.filter((name) => !FULL_ENGINE.test(name)).map(toPath),
};
const megabytes = Math.ceil(
  openings.reduce(
    (total, name) => total + gzipSync(contents.get(name)).length,
    0,
  ) / 1e6,
);
await writeFile(
  join(out, "offline.json"),
  JSON.stringify({ version, megabytes, openings: openings.map(toPath) }),
);
const worker = await readFile(
  join(root, "scripts", "pages", "worker.js"),
  "utf8",
);
await writeFile(
  join(out, "worker.js"),
  `self.BUILD = ${JSON.stringify(build)};\n${worker}`,
);
console.log(
  `offline ${version}: ${build.core.length + build.engine.length} core files, ${openings.length} opening files (${megabytes} MB)`,
);
