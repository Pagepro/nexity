import { client } from "@/sanity/lib/client";
import { type PublishedRead, readPublished } from "@/sanity/lib/read-published";

const publishedClient = client.withConfig({ stega: false });

// Never reads `draftMode()` and keeps stega off: text that leaves the site (the Markdown
// route) must be published content without invisible characters.
export const fetchPublished = <T = unknown>(read: PublishedRead): Promise<T> =>
  readPublished<T>(publishedClient, read);
