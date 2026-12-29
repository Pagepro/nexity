import type { Metadata } from "next";

// The Studio badge (`studio/src/sanity/ui/site-status-badge.ts`) reads this tag from the public
// page to tell whether it shows the published version. Every routed document needs it.
export const buildRevisionMeta = (
  document: { _rev?: string | null } | null | undefined,
): Pick<Metadata, "other"> =>
  document?._rev ? { other: { "sanity-rev": document._rev } } : {};
