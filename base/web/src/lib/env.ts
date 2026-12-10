import { resolveIsIndexable } from "./seo-robots";
import { resolveBaseUrl } from "@/setup/base-url";

export const dev = process.env.NODE_ENV !== "production";

export const BASE_URL = dev ? "http://localhost:3000" : resolveBaseUrl();

// Server-only, read at module scope: changing it needs a redeploy.
export const IS_INDEXABLE = resolveIsIndexable({
  isIndexableFlag: process.env.IS_INDEXABLE,
  deploymentEnv: process.env.VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV,
});
