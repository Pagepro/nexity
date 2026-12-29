import type { DocumentBadgeDescription } from "sanity";

// Sanity refreshes its CDN first: seconds to a minute, about two after a bulk import.
const UPDATE_WINDOW_MS = 300_000;

// On every page and with no page of their own: the header and footer components print
// `sanity-rev-<type>`, and the homepage stands for the whole site.
const SHARED_TYPES = ["header", "footer", "site"];

export const locateRevision = <T extends { _type: string }>(
  document: T,
  resolvePath: (document: T) => string | undefined,
) =>
  SHARED_TYPES.includes(document._type)
    ? { path: "/", metaName: `sanity-rev-${document._type}` }
    : { path: resolvePath(document), metaName: "sanity-rev" };

/** `null`: the page is not there. `undefined`: the page does not say which version it shows. */
export type ShownRevision = string | null | undefined;

export const readShownRevision = (
  response: { ok: boolean; redirected: boolean; html: string },
  metaName: string,
): ShownRevision => {
  if (response.redirected) return undefined;
  if (!response.ok) return null;

  return response.html.match(
    new RegExp(`<meta name="${metaName}" content="([^"]+)"`),
  )?.[1];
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

  const page = path === "/" ? "The homepage" : path;

  if (shown === published._rev) {
    return {
      label: "On the site",
      title: `${page} shows the last published version.`,
      color: "success",
    };
  }

  if (now - Date.parse(published._updatedAt) < UPDATE_WINDOW_MS) {
    return {
      label: "Updating the site…",
      title: `${page} does not show the last published version yet.`,
      color: "primary",
    };
  }

  return {
    label: "Not on the site yet",
    title: `${page} still shows an older version. Publish again, or tell your developer.`,
    color: "warning",
  };
};
