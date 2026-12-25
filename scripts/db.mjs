import { execFileSync, spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, ".postgres");
const logFile = join(dataDir, "server.log");
const host = "127.0.0.1";
const port = "5463";
const user = "chesslab";
const password = "chesslab";
const database = "chesslab";

const listVersions = (base, suffix) =>
  existsSync(base)
    ? readdirSync(base)
        .sort((a, b) => Number.parseFloat(b) - Number.parseFloat(a))
        .map((name) => join(base, name, ...suffix))
    : [];

const homebrew = (base) =>
  existsSync(base)
    ? readdirSync(base)
        .filter((name) => name.startsWith("postgresql"))
        .sort()
        .reverse()
        .map((name) => join(base, name, "bin"))
    : [];

const binDir = [
  ...(process.env.PATH ?? "").split(delimiter),
  ...listVersions("/Applications/Postgres.app/Contents/Versions", ["bin"]),
  ...homebrew("/opt/homebrew/opt"),
  ...homebrew("/usr/local/opt"),
  ...listVersions("/usr/lib/postgresql", ["bin"]),
].find((dir) => existsSync(join(dir, "initdb")) && existsSync(join(dir, "pg_ctl")));

const command = process.argv[2] ?? "up";

if (!binDir) {
  console.error(
    "Không tìm thấy PostgreSQL trên máy. Cài Postgres.app hoặc Homebrew postgresql, hoặc chạy: docker compose up -d",
  );
  process.exit(1);
}

const bin = (name) => join(binDir, name);
const env = { ...process.env, PGPASSWORD: password };
const isRunning = () =>
  existsSync(join(dataDir, "PG_VERSION")) &&
  spawnSync(bin("pg_ctl"), ["status", "-D", dataDir]).status === 0;

const initialise = () => {
  const temp = mkdtempSync(join(tmpdir(), "chesslab-"));
  const passwordFile = join(temp, "password");
  writeFileSync(passwordFile, password, { mode: 0o600 });
  try {
    execFileSync(
      bin("initdb"),
      [
        "-D",
        dataDir,
        "-U",
        user,
        "--auth=scram-sha-256",
        `--pwfile=${passwordFile}`,
        "--encoding=UTF8",
        "--locale=C",
      ],
      { stdio: "ignore" },
    );
  } finally {
    rmSync(temp, { recursive: true });
  }
  appendFileSync(
    join(dataDir, "postgresql.conf"),
    `\nlisten_addresses = '${host}'\nport = ${port}\nunix_socket_directories = ''\n`,
  );
};

const up = () => {
  if (!existsSync(join(dataDir, "PG_VERSION"))) initialise();
  if (!isRunning()) {
    execFileSync(bin("pg_ctl"), ["start", "-w", "-D", dataDir, "-l", logFile], {
      stdio: "ignore",
    });
  }
  const connection = ["-h", host, "-p", port, "-U", user];
  const exists = execFileSync(
    bin("psql"),
    [
      ...connection,
      "-d",
      "postgres",
      "-Atc",
      `select 1 from pg_database where datname = '${database}'`,
    ],
    { env, encoding: "utf8" },
  ).trim();
  if (exists !== "1") {
    execFileSync(bin("createdb"), [...connection, database], { env });
  }
  console.log(`PostgreSQL đang chạy tại ${host}:${port}`);
};

const down = () => {
  if (isRunning()) {
    execFileSync(bin("pg_ctl"), ["stop", "-D", dataDir, "-m", "fast"], {
      stdio: "ignore",
    });
  }
  console.log("PostgreSQL đã dừng");
};

if (command === "up") up();
else if (command === "down") down();
else if (command === "status") {
  console.log(isRunning() ? "đang chạy" : "đã dừng");
} else {
  console.error("Dùng: node scripts/db.mjs up|down|status");
  process.exit(1);
}
