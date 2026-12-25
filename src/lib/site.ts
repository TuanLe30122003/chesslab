export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const asset = (path: string) => `${BASE_PATH}${path}`;

export const pageUrl = (path: string) =>
  `${BASE_PATH}${path}${STATIC_SITE ? "/" : ""}`;

export const studyHref = (id: string) =>
  STATIC_SITE ? `/study/open?id=${id}` : `/study/${id}`;
