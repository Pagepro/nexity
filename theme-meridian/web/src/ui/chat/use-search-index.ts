import { useEffect, useState } from "react";

import type { SearchIndexItem } from "@/lib/search/search-index";

import { SEARCH_INDEX_ENDPOINT } from "./constants";

// One fetch per page load, shared by every open and close of the panel.
let indexRequest: Promise<SearchIndexItem[]> | null = null;

const loadIndex = (): Promise<SearchIndexItem[]> => {
  indexRequest ??= fetch(SEARCH_INDEX_ENDPOINT)
    .then((response) => (response.ok ? response.json() : { items: [] }))
    .then((data: { items?: SearchIndexItem[] }) => data.items ?? [])
    .catch(() => {
      // "Jump to" is an extra: without the index the chat still answers.
      indexRequest = null;

      return [];
    });

  return indexRequest;
};

export const useSearchIndex = (isEnabled: boolean): SearchIndexItem[] => {
  const [items, setItems] = useState<SearchIndexItem[]>([]);

  useEffect(() => {
    if (!isEnabled) return;

    let isCurrent = true;
    void loadIndex().then((loaded) => {
      if (isCurrent) setItems(loaded);
    });

    return () => {
      isCurrent = false;
    };
  }, [isEnabled]);

  return items;
};
