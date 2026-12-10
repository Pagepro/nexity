// The chat is opt-in: no key, no chat bar and no billed model call. Pages are static, so
// a key added later shows on the next deploy (the API route reads it per request).
export const isChatConfigured = () => Boolean(process.env.AI_GATEWAY_API_KEY?.trim());
