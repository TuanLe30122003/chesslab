import { useMediaQuery } from "./use-media-query";

export const useWideLayout = () =>
  useMediaQuery("(min-width: 1024px) and (min-height: 501px)", true);

export const useCompactHeader = () =>
  useMediaQuery("(max-width: 767px), (max-height: 500px)");
