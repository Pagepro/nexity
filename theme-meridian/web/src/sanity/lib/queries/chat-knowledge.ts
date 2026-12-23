import { defineQuery } from "groq";

// What the chat assistant's tools read. Published content only, through `fetchPublished`.

export const ChatPricingQuery = defineQuery(`
*[_type == "page" && count(sections[_type == "pricing"]) > 0]
  | order(select(metadata.slug.current in ["pricing", "/pricing"] => 0, 1) asc)[0] {
  "slug": metadata.slug.current,
  "footnote": sections[_type == "pricing"][0].footnote,
  "plans": sections[_type == "pricing"][0].plans[] {
    name,
    monthlyPrice,
    yearlyPrice,
    priceSuffix,
    badge,
    features
  }
}
`);

export const ChatCaseStudiesQuery = defineQuery(`
*[_type == "case-study"] | order(publishedAt desc)[0...8] {
  _id,
  "title": metadata.title,
  category,
  excerpt,
  "slug": metadata.slug.current,
  metrics[] { value, label }
}
`);

export const ChatIntegrationsQuery = defineQuery(`
*[_type == "integration"] | order(category asc, name asc) { name, category }
`);

export const ChatPageSlugsQuery = defineQuery(`
*[_type == "page" && defined(metadata.slug.current)].metadata.slug.current
`);

export const ChatPostsQuery = defineQuery(`
*[_type == "post"] | order(publishedAt desc)[0...12] {
  "title": metadata.title,
  "slug": metadata.slug.current,
  excerpt,
  "bodyText": pt::text(body)
}
`);

export const ChatPodcastEpisodesQuery = defineQuery(`
*[_type == "podcast-episode"] | order(publishedAt desc)[0...8] {
  "title": metadata.title,
  "slug": metadata.slug.current,
  summary,
  "notesText": pt::text(showNotes)
}
`);
