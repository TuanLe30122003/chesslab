import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const branch = "gh-pages";
const scratch = await mkdtemp(join(tmpdir(), "chesslab-pages-"));
const env = { ...process.env, GIT_INDEX_FILE: join(scratch, "index") };

const run = (env, args) =>
  execFileSync("git", args, {
    cwd: root,
    env,
    encoding: "utf8",
    maxBuffer: 1 << 28,
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();

const git = (...args) => run(process.env, args);
const stage = (...args) => run(env, args);

try {
  const source = git("rev-parse", "--short", "HEAD");
  const dirty = git("status", "--porcelain", "--untracked-files=no") !== "";
  stage(`--work-tree=${join(root, "out")}`, "add", "--all", "--force", ".");
  const tree = stage("write-tree");
  const message = `Deploy ${source}${dirty ? " with local changes" : ""}`;
  const commit = git("commit-tree", tree, "-m", message);
  git("push", "--force", "origin", `${commit}:refs/heads/${branch}`);
  console.log(`${message}: pushed to ${branch}`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
