# Tracing SEO in Nexity

Start at the folder containing `web/` and `studio/`. Read its `AGENTS.md` and the search checks in `docs/guides/before-release.md`. Use the site's own source if it has diverged from these conventions. The CLI recognizes files without importing application code. It models the starter defaults. Verify them before diagnosing a customized site.

## Published evidence

Read a published export when available. In a connected Sanity project use the published perspective and this projection. Save only its JSON result in private working storage outside Git. A local NDJSON export is also supported. Do not import data, send unpublished content or request a write token.

```groq
*[_type in ["site","page","post","case-study","podcast-episode","blog-listing-page",
  "case-studies-listing-page","podcast-listing-page"] && !(_id in path("drafts.**"))
  && !(_id in path("versions.**"))]{
  _id, _type, title, excerpt, summary, seo{title, description},
  "sectionCount": coalesce(count(sections), 0),
  metadata{slug, title, seoTitle, description, noIndex, noFollow, canonical}
}
```

```sh
node "<skill>/scripts/audit.mjs" --site="https://example.com" --project=. --documents="published.json" --environment=production
node "<skill>/scripts/audit.mjs" --site="https://example.com" --documents="published.ndjson" --offline
```

For a single page, include the matching document's text fields when you need a precise edit location. For example, add the following projection inside the query above with `$id` set to the published document ID. Fetch only the relevant fields for that document.

```groq
_id == $id => {
  body[]{_key, _type, children[]{_type, text}},
  sections[]{_key, content[]{_key, _type, children[]{_type, text}}}
},
```

The script matches plain text blocks with the server text. A unique match can identify a keyed path in `body`, `content`, `sections[].content`, `showNotes` or `transcript`. It can also match an excerpt, summary or detail title. Repeated text, references and unprojected fields may need manual tracing. Confirm the location in Studio before editing.

For a complete, unprojected dataset export only, add `--full-export`. It treats an omitted `sections` field as empty. A partial export without `sectionCount` cannot support that conclusion. When a page has zero local sections, inspect global sections, the visible content and incoming calls to action before recommending a change.

The offline run estimates sitemap membership and description sources. It makes no requests. It cannot certify a launch. Match published documents by type and slug. The home slug is `/`, pages can have nested paths, detail types add their route prefix and listing singletons have fixed IDs. Unknown or unrouted document types are outside the projection. Adapt the query and verify routing when a project has custom types.

## Follow one affected request

| Symptom | Where to check |
|---|---|
| A field is populated but the response differs | `studio/src/sanity/schemaTypes/objects/metadata.tsx` → `web/src/sanity/lib/fragments/metadata.ts` → the route query → `generateMetadata`. Check the actual published revision and cache invalidation. |
| Unexpected title or description | `studio/src/sanity/lib/seo-title.ts` supplies title precedence and the brand suffix. Check `web/src/lib/processMetadata.ts` or the detail route. Posts and case studies use the excerpt before site defaults. An episode can use its summary. The social title can intentionally differ from the search title. |
| Unexpected H1 | Check `web/src/ui/sections/page-heading.ts`, global sections and listing content. The first section that actually renders a heading can supply H1. An accessible fallback may use `sr-only`. |
| Whole deployment blocked | Read `web/src/lib/seo-robots.ts`, `web/src/lib/env.ts` and `web/src/app/robots.ts`. Preview and development on Vercel deliberately block indexing. An unset flag only opens Vercel production. Check HTTP headers separately. Do not infer the environment from a hostname. |
| One document excluded | Inspect `metadata.noIndex`. It can remove the sitemap entry and suppress JSON-LD even when the deployment permits indexing. Confirm the page's intended audience before asking for a change. |
| Wrong URL or XML | Compare `web/src/lib/resolveUrl.ts`, `web/src/lib/sitemap.ts` and `web/src/app/sitemaps/all.xml/route.ts`. Check the public `/sitemap.xml` rewrite. A defined canonical override removes a document even if the override points back to itself. |
| Missing graph, wrong structured data | Check `web/src/lib/schema-org/route-graph.ts`, `build-graph.ts`, site settings and the document override. Compare JSON-LD types, IDs and data against visible content. Check alternate-host URLs and unresolved references. |
| Markdown mismatch | Read `docs/guides/markdown-for-agents.md`. Test `/index.md` or `/x.md` and content negotiation. The Markdown response should be noindex and point back to HTML. The directory and sitemap use different canonical filters. |

For a shared defect, report the affected templates and one verified file and line. If only a public URL was available, explain which evidence would establish the cause. Never claim access to CMS settings from HTML alone.
