import { readFileSync } from "node:fs";
import { join } from "node:path";
import { OpeningBook } from "@/lib/openings/book";
import type { RawBook } from "@/lib/openings/types";

export const readBook = () =>
  new OpeningBook(
    JSON.parse(
      readFileSync(join(process.cwd(), "public/data/openings.json"), "utf8"),
    ) as RawBook,
  );
