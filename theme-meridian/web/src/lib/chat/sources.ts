// A single leading slash: `//host` is a link to another site.
const PATH_PATTERN = /^\/(?!\/)[\w\-/]*$/;
const MAX_SOURCES = 6;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : null;

const pathOf = (item: unknown): unknown => {
  const record = asRecord(item);

  return record?.path ?? record?.sourcePath;
};

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const pathsIn = (output: Record<string, unknown>): unknown[] => [
  output.sourcePath,
  // The card shows the first case study, so that is the one the conversation used.
  ...listOf(output.caseStudies).slice(0, 1).map(pathOf),
  ...listOf(output.hits).map(pathOf),
  ...listOf(output.facts).map(pathOf),
];

/**
 * The site pages the conversation's tool results came from, in the order they were used.
 * The outputs travel back from the browser, so every path is checked before it is linked.
 */
export const collectSourcePaths = (outputs: unknown[]): string[] => {
  const paths = outputs
    .map(asRecord)
    .flatMap((output) => (output ? pathsIn(output) : []))
    .filter(
      (path): path is string => typeof path === "string" && PATH_PATTERN.test(path),
    );

  return [...new Set(paths)].slice(0, MAX_SOURCES);
};
