import { OPEN_CHAT_EVENT } from "./constants";

// The chat bar loads after the first interaction, and a press on the header's search
// button can be that interaction: the request is kept here until the bar mounts.
let isOpenPending = false;

/** Open the chat panel from anywhere on the page (the header's search button). */
export const requestChatOpen = () => {
  isOpenPending = true;
  window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
};

export const hasPendingChatOpen = () => isOpenPending;

export const clearPendingChatOpen = () => {
  isOpenPending = false;
};
