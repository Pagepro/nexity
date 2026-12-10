export const CHAT_LIMITS = {
  messages: 30,
  // The whole history travels with every question: the cap bounds what one request can cost.
  requestCharacters: 120_000,
  pathname: 200,
  section: 160,
  // The page the visitor is on travels in the system prompt, cut at this length.
  pageCharacters: 12_000,
  steps: 5,
  followUps: 3,
  followUpCharacters: 90,
  summaryPoints: 8,
  summaryValue: 240,
  seats: 10_000,
  leadName: 120,
  leadEmail: 254,
  leadContext: 240,
  leadSummary: 2000,
} as const;
