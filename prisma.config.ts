import "dotenv/config";
import { defineConfig } from "prisma/config";

const LOCAL_DATABASE = "postgresql://chesslab:chesslab@127.0.0.1:5463/chesslab";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? LOCAL_DATABASE },
});
