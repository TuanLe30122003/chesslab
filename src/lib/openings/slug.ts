import { foldText } from "./book";

export const slugify = (value: string) =>
  foldText(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
