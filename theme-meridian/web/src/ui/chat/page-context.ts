import { CHAT_LIMITS } from "@/lib/chat/limits";

/** The heading of the page section that sits in the middle of the screen, or "". */
export const currentSectionHeading = (): string => {
  const middle = window.innerHeight / 2;

  for (const section of document.querySelectorAll("#main-content section")) {
    const { top, bottom } = section.getBoundingClientRect();
    if (top > middle || bottom < middle) continue;

    return (section.querySelector("h1, h2, h3")?.textContent ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, CHAT_LIMITS.section);
  }

  return "";
};
