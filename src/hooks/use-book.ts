import { useEffect, useState } from "react";
import { loadBook, type OpeningBook } from "@/lib/openings/book";

let loaded: OpeningBook | null = null;

export function useBook(): { book: OpeningBook | null; failed: boolean } {
  const [state, setState] = useState({ book: loaded, failed: false });

  useEffect(() => {
    if (loaded) return;
    let active = true;
    loadBook().then(
      (book) => {
        loaded = book;
        if (active) setState({ book, failed: false });
      },
      () => {
        if (active) setState({ book: null, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return state;
}
