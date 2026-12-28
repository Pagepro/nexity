import { useEffect, useState } from "react";
import type { DocumentBadgeComponent, SanityDocument } from "sanity";

import {
  type ShownRevision,
  describeSiteStatus,
  readShownRevision,
} from "../lib/site-status";

const POLL_MS = 3_000;
const SLOW_POLL_MS = 30_000;
const SLOW_AFTER_POLLS = 40;

export type SitePathResolver = (document: SanityDocument) => string | undefined;

// `omit`: with the draft-mode cookie the page would answer with the draft, not what visitors see.
const fetchShownRevision = async (path: string, signal: AbortSignal) => {
  const response = await fetch(path, {
    cache: "no-store",
    credentials: "omit",
    headers: { accept: "text/html" },
    signal,
  });

  return readShownRevision({
    ok: response.ok,
    redirected: response.redirected,
    html: await response.text(),
  });
};

// Asks the public page itself, so it needs no record in the dataset. Works only where the Studio
// runs on the site's own origin (`/admin`).
export const createSiteStatusBadge = (
  resolvePath: SitePathResolver,
): DocumentBadgeComponent =>
  function SiteStatusBadge({ published, version }) {
    const [check, setCheck] = useState<{
      path: string;
      shown: ShownRevision;
      now: number;
    }>();
    const path = published && !version ? resolvePath(published) : undefined;
    const revision = published?._rev;

    useEffect(() => {
      if (!path) return;

      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout>;
      let polls = 0;

      const poll = async () => {
        const shown = await fetchShownRevision(path, controller.signal).catch(
          () => undefined,
        );
        if (controller.signal.aborted) return;

        setCheck({ path, shown, now: Date.now() });
        polls += 1;
        if (shown !== revision) {
          timer = setTimeout(poll, polls < SLOW_AFTER_POLLS ? POLL_MS : SLOW_POLL_MS);
        }
      };

      void poll();

      return () => {
        controller.abort();
        clearTimeout(timer);
      };
    }, [path, revision]);

    if (!published || !path || check?.path !== path) return null;

    return describeSiteStatus({ published, ...check });
  };
