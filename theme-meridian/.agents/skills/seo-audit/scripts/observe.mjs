import { createHash } from "node:crypto";
import { address } from "./http.mjs";

const spaces = (text) => text.replace(/\s+/g, " ").trim();
const decode = (text) =>
  text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|ndash|mdash|rsquo|hellip);/gi, (s, key) => {
    const number = key[1]?.toLowerCase() === "x" ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    if (key.startsWith("#")) return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : s;
    return {
      amp: "&",
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'",
      nbsp: " ",
      ndash: "–",
      mdash: "—",
      rsquo: "’",
      hellip: "…",
    }[key.toLowerCase()];
  });

function matches(pattern, value) {
  const anchored = pattern.endsWith("$");
  const parts = (anchored ? pattern.slice(0, -1) : pattern).split("*");
  if (!value.startsWith(parts[0])) return false;
  let offset = parts[0].length;
  for (let i = 1; i < parts.length; i++) {
    if (anchored && i === parts.length - 1) return value.slice(offset).endsWith(parts[i]);
    const start = value.indexOf(parts[i], offset);
    if (start < 0) return false;
    offset = start + parts[i].length;
  }
  return !anchored || offset === value.length;
}

export function robots(text) {
  const maps = [],
    groups = [];
  let group;
  for (const raw of text.split(/\r?\n/)) {
    const [, name, value] =
      raw
        .split("#")[0]
        .trim()
        .match(/^([a-z-]+)\s*:\s*(.*)$/i) || [];
    if (!name) continue;
    const field = name.toLowerCase();
    if (field === "sitemap" && value) maps.push(value);
    if (field === "user-agent" && value) {
      if (!group || group.hasRule) groups.push((group = { agents: [], rules: [], hasRule: false }));
      group.agents.push(value.toLowerCase());
    } else if (group && (field === "allow" || field === "disallow")) {
      // An empty rule ends the agent list even though it has no path to match.
      group.hasRule = true;
      if (value.startsWith("/")) group.rules.push({ pattern: value, allow: field === "allow" });
    }
  }
  function forAgent(agent) {
    const named = groups.filter((g) => g.agents.includes(agent.toLowerCase()));
    const selected = named.length ? named : groups.filter((g) => g.agents.includes("*"));
    const rules = selected
      .flatMap((g) => g.rules)
      .sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow));
    return (url) => {
      const { pathname, search } = new URL(url);
      return rules.find((r) => matches(r.pattern, pathname + search)) || { allow: true, pattern: "" };
    };
  }
  return { maps, google: forAgent("googlebot"), crawler: forAgent("nexityaudit") };
}

export function sitemap(xml) {
  const source = xml
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim()
    .replace(/^(?:<\?xml(?:-stylesheet)?\s+[^>]*\?>\s*)+/i, "");
  const root = source.match(/^<((?:[\w-]+:)?(sitemapindex|urlset))\b[^>]*>([\s\S]*)<\/\1\s*>$/i);
  if (!root) return null;
  const index = root[2].toLowerCase() === "sitemapindex";
  const urls = [];
  let rejected = 0;
  for (const item of root[3].matchAll(/<((?:[\w-]+:)?(url|sitemap))\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)) {
    if (item[2].toLowerCase() !== (index ? "sitemap" : "url")) return null;
    const value = item[3].match(/<(?:[\w-]+:)?loc\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?loc\s*>/i)?.[1]?.trim();
    const url = value && address(value.startsWith("<![CDATA[") ? value.slice(9, -3) : decode(value));
    if (url) urls.push(url);
    else rejected++;
  }
  return urls.length || rejected || !root[3].trim() ? { index, urls, rejected } : null;
}

function attributes(raw) {
  const attrs = Object.create(null);
  for (const [, name, a, b, c] of raw.matchAll(/([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    attrs[name.toLowerCase()] ??= decode(a ?? b ?? c ?? "").trim();
  }
  return attrs;
}

function graph(raw, schema) {
  try {
    const data = JSON.parse(raw);
    const entries = Array.isArray(data) ? data : [data];
    for (const item of entries.flatMap((node) => node?.["@graph"] ?? node)) {
      if (!item || typeof item !== "object") {
        schema.invalid++;
        continue;
      }
      const types = [item["@type"]].flat().filter((type) => typeof type === "string" && type.trim());
      for (const type of types) schema.types.add(type);
      if (schema.articles && types.some((type) => /(?:^|\/)(?:Article|BlogPosting|NewsArticle)$/.test(type))) {
        const missing = ["headline", "author", "datePublished", "image"].filter(
          (field) =>
            ![item[field]]
              .flat()
              .some((value) =>
                typeof value === "string"
                  ? value.trim()
                  : value && typeof value === "object" && Object.keys(value).length,
              ),
        );
        schema.articles.push({ missing });
      }
      const id = item["@id"];
      if (typeof id === "string" && item["@type"]) schema.ids.push(id);
      for (const field of ["publisher", "isPartOf", "breadcrumb", "mainEntity", "author"]) {
        for (const ref of [item[field]].flat()) {
          if (typeof ref?.["@id"] === "string" && !ref["@type"]) schema.refs.push(ref["@id"]);
        }
      }
    }
  } catch {
    schema.invalid++;
  }
}

export function canonicalHeaders(header = "", url) {
  return [...header.matchAll(/<([^>]+)>\s*;([^,]*)/gi)]
    .filter((match) => /\brel\s*=\s*["']?canonical\b/i.test(match[2]))
    .map((match) => address(match[1], url));
}

export function directives(values = "") {
  const tokens = [];
  for (const text of Array.isArray(values) ? values : [values]) {
    let applies = true;
    for (let part of text.toLowerCase().split(",")) {
      const prefix = part.match(/^\s*([\w-]+)\s*:/);
      if (prefix) {
        if (["max-snippet", "max-video-preview", "max-image-preview", "unavailable_after"].includes(prefix[1]))
          continue;
        applies = prefix[1] === "googlebot";
        part = part.slice(prefix[0].length);
      }
      if (applies) tokens.push(...part.trim().split(/\s+/));
    }
  }
  return {
    noindex: tokens.includes("noindex") || tokens.includes("none"),
    nofollow: tokens.includes("nofollow") || tokens.includes("none"),
  };
}

export function observe(html, response, singlePage = true) {
  const tags = [],
    headings = [],
    links = [],
    languages = [],
    images = [],
    copy = [],
    main = [],
    article = [],
    regions = [];
  const schema = { blocks: 0, invalid: 0, types: new Set(), ids: [], refs: [] };
  if (singlePage) schema.articles = [];
  let imageCount = 0,
    inMain = false,
    articleDepth = 0,
    articleCount = 0,
    articleTitle = false;
  let region = "body",
    place = "head",
    base = response.final,
    lang = "",
    heading,
    anchor;
  const scan = /<!--[\s\S]*?(?:-->|$)|<\/?([a-z][\w:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  const rawEnd = /<\/(script|style|template|svg|noscript|textarea|title)\s*>/gi;
  let offset = 0;
  const add = (name, value) => tags.push({ name, value, place });
  const cleanUrl = (href) => address(href, base);
  function append(end) {
    const text = spaces(decode(html.slice(offset, end)));
    if (!text) return;
    if (heading) heading.text = spaces(heading.text + " " + text).slice(0, 300);
    if (anchor) anchor.text = spaces(anchor.text + " " + text).slice(0, 160);
    if (place === "body" && (region === "body" || heading?.region === "body")) {
      copy.push(text);
      if (singlePage && inMain) main.push(text);
      if (singlePage && articleDepth === 1) article.push(text);
    }
  }
  for (let token; (token = scan.exec(html));) {
    append(token.index);
    offset = scan.lastIndex;
    if (!token[1]) continue;
    const tag = token[1].toLowerCase();
    const closing = token[0][1] === "/";
    if (tag === "main") inMain = !closing;
    if (tag === "article") {
      articleDepth = Math.max(0, articleDepth + (closing ? -1 : 1));
      if (!closing && articleDepth === 1) articleCount++;
    }
    if (["nav", "footer", "header", "aside", "form"].includes(tag)) {
      if (closing) region = regions.pop() ?? "body";
      else {
        regions.push(region);
        region = tag;
      }
    }
    if (closing) {
      if (tag === "head") place = "body";
      if (tag === "a") anchor = null;
      if (/^h[1-6]$/.test(tag)) heading = null;
      continue;
    }
    const a = attributes(token[2]);
    if (tag === "html") lang = a.lang || "";
    if (tag === "body") place = "body";
    if (tag === "base" && a.href) base = cleanUrl(a.href) || base;
    if (["script", "style", "template", "svg", "noscript", "textarea", "title"].includes(tag)) {
      if (tag === "svg" && token[0].endsWith("/>")) continue;
      rawEnd.lastIndex = offset;
      let end;
      while ((end = rawEnd.exec(html)) && end[1].toLowerCase() !== tag) {}
      const raw = html.slice(offset, end?.index ?? html.length);
      if (singlePage && anchor && tag === "svg" && !anchor.text && a["aria-hidden"] !== "true") {
        const label = a["aria-label"] || raw.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1];
        if (label) anchor.text = spaces(decode(label)).slice(0, 160);
      }
      if (tag === "title") add("title", spaces(decode(raw)));
      if (tag === "script" && a.type?.toLowerCase().split(";")[0] === "application/ld+json") {
        schema.blocks++;
        graph(raw, schema);
      }
      offset = scan.lastIndex = end ? rawEnd.lastIndex : html.length;
    } else if (tag === "meta") {
      const name = (a.name || a.property || "").toLowerCase();
      if (
        [
          "robots",
          "googlebot",
          "description",
          "viewport",
          "og:title",
          "og:description",
          "og:type",
          "og:url",
          "og:image",
          "twitter:card",
        ].includes(name) ||
        (singlePage &&
          ["twitter:title", "twitter:description", "twitter:image", "twitter:image:src"].includes(name))
      ) {
        add(
          name,
          ["og:url", "og:image", "twitter:image", "twitter:image:src"].includes(name)
            ? cleanUrl(a.content)
            : a.content || "",
        );
      }
    } else if (tag === "link") {
      const rel = a.rel?.toLowerCase().split(/\s+/) || [];
      if (rel.includes("canonical")) add("canonical", cleanUrl(a.href));
      if (rel.includes("alternate") && a.hreflang) languages.push({ code: a.hreflang, url: cleanUrl(a.href) });
      if (rel.includes("alternate") && a.type === "text/markdown") add("markdown", cleanUrl(a.href));
    } else if (tag === "a") {
      anchor = null;
      const url = cleanUrl(a.href);
      if (url && !a.href.startsWith("#")) {
        anchor = {
          url,
          region,
          text: a["aria-label"] || "",
          nofollow: /\bnofollow\b/i.test(a.rel),
          ...(a.download !== undefined && { download: true }),
        };
        if (singlePage && (a["aria-labelledby"] || a.title)) anchor.labelHint = true;
        links.push(anchor);
      }
    } else if (/^h[1-6]$/.test(tag)) {
      const location = region === "header" && (inMain || articleDepth) ? "body" : region;
      if (articleDepth === 1 && tag === "h1" && location === "body") articleTitle = true;
      headings.push(
        (heading = {
          level: Number(tag[1]),
          text: "",
          srOnly: /\bsr-only\b/.test(a.class),
          region: location,
        }),
      );
    } else if (tag === "img") {
      imageCount++;
      if (anchor && !anchor.text && a.alt) anchor.text = a.alt;
      if (!a.alt) images.push({ src: cleanUrl(a.src), missing: a.alt === undefined });
    }
  }
  for (const value of canonicalHeaders(response.link, response.final))
    tags.push({ name: "canonical", value, place: "http" });
  const values = (name) => tags.filter((t) => t.name === name).map((t) => t.value);
  const flags = [response.robots, ...values("robots"), ...values("googlebot")].map((s) => directives(s));
  if (singlePage) append(html.length);
  const singleArticle =
    articleCount === 1 && article.length && (articleTitle || values("og:type").includes("article"));
  const content = spaces((singleArticle ? article : main.length ? main : copy).join(" "));
  return {
    tags,
    lang,
    headings,
    links,
    images,
    ...(singlePage && { imageCount, content }),
    languages,
    schema: { ...schema, types: [...schema.types] },
    title: values("title")[0],
    description: values("description")[0],
    canonical: values("canonical")[0],
    noindex: flags.some((f) => f.noindex),
    nofollow: flags.some((f) => f.nofollow),
    excerpt: content.slice(0, 480),
    words: content.split(/\s+/).filter(Boolean).length,
    digest: content.length < 240 ? null : createHash("sha256").update(content.toLowerCase()).digest("hex"),
  };
}
