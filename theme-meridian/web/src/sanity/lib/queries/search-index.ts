import { defineQuery } from "groq";

// Every published document with its own URL, for the header search's "Jump to" list.
// A page marked "no index" stays out, like in the sitemap.
export const SearchIndexQuery = defineQuery(`
{
  "pages": *[_type == "page" && defined(metadata.slug.current) && metadata.noIndex != true] {
    _id,
    "title": metadata.title,
    "slug": metadata.slug.current,
    "description": metadata.description
  },
  "listings": *[_type in ["blog-listing-page", "case-studies-listing-page", "podcast-listing-page", "benchmarks-listing-page"]
    && metadata.noIndex != true] {
    _id,
    _type,
    "title": metadata.title,
    "description": metadata.description
  },
  "caseStudies": *[_type == "case-study" && metadata.noIndex != true]
    | order(publishedAt desc)[0...50] {
    _id,
    "title": metadata.title,
    "slug": metadata.slug.current,
    "description": excerpt,
    "badge": category
  },
  "posts": *[_type == "post" && metadata.noIndex != true] | order(publishedAt desc)[0...100] {
    _id,
    "title": metadata.title,
    "slug": metadata.slug.current,
    "description": excerpt,
    "badge": category
  },
  "episodes": *[_type == "podcast-episode" && metadata.noIndex != true]
    | order(publishedAt desc)[0...50] {
    _id,
    "title": metadata.title,
    "slug": metadata.slug.current,
    "description": summary,
    "badge": topic
  },
  "industries": *[_type == "industry" && metadata.noIndex != true] | order(metadata.title asc) {
    _id,
    "title": metadata.title,
    "slug": metadata.slug.current,
    "description": summary
  }
}
`);
