export interface TextChunk {
  heading: string;
  text: string;
}

const HEADING_PATTERN = /^#{1,4}\s+(.*)$/;

export const searchTerms = (query: string): string[] => [
  ...new Set(
    query
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((term) => term.length > 2),
  ),
];

/** Markdown down to the words a visitor reads: no frontmatter, link targets or emphasis marks. */
export const plainText = (markdown: string): string =>
  markdown
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>|]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();

/** One chunk per heading, so a hit quotes the part of the page that answers. */
export const chunkMarkdown = (markdown: string): TextChunk[] => {
  const chunks: TextChunk[] = [];
  let current: TextChunk = { heading: "", text: "" };

  for (const line of plainText(markdown).split("\n")) {
    const heading = line.match(HEADING_PATTERN);

    if (heading) {
      if (current.text.trim()) chunks.push(current);
      current = { heading: heading[1].trim(), text: "" };
    } else if (line.trim()) {
      current.text += `${current.text ? " " : ""}${line.trim()}`;
    }
  }

  if (current.text.trim()) chunks.push(current);

  return chunks;
};

// A term in the heading counts more: the heading says what the chunk is about.
export const scoreChunk = (chunk: TextChunk, terms: string[]): number => {
  const heading = chunk.heading.toLowerCase();
  const text = chunk.text.toLowerCase();

  return terms.reduce(
    (score, term) =>
      score + (heading.includes(term) ? 3 : 0) + (text.includes(term) ? 1 : 0),
    0,
  );
};

export const snippet = (text: string, maxLength: number): string =>
  text.length <= maxLength ? text : `${text.slice(0, maxLength).trimEnd()}…`;
