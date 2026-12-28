import type { DocumentBadgeDescription } from "sanity";

// Sanity refreshes its CDN first: seconds to a minute, about two after a bulk import.
const UPDATE_WINDOW_MS = 300_000;

/** `null`: the page is not there. `undefined`: the page does not say which version it shows. */
export type ShownRevision = string | null | undefined;

export const readShownRevision = (response: {
  ok: boolean;
  redirected: boolean;
  html: string;
}): ShownRevision => {
  if (response.redirected) return undefined;
  if (!response.ok) return null;

  return response.html.match(/<meta name="sanity-rev" content="([^"]+)"/)?.[1];
};

export const describeSiteStatus = ({
  published,
  shown,
  path,
  now,
}: {
  published: { _rev: string; _updatedAt: string };
  shown: ShownRevision;
  path: string;
  now: number;
}): DocumentBadgeDescription | null => {
  if (shown === undefined) return null;

  if (shown === published._rev) {
    return {
      label: "On the site",
      title: `${path} shows the last published version.`,
      color: "success",
    };
  }

  if (now - Date.parse(published._updatedAt) < UPDATE_WINDOW_MS) {
    return {
      label: "Updating the site…",
      title: `${path} does not show the last published version yet.`,
      color: "primary",
    };
  }

  return {
    label: "Not on the site yet",
    title: `${path} still shows an older version. Publish again, or tell your developer.`,
    color: "warning",
  };
};
