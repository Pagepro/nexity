import { Resend } from "resend";
import { z } from "zod";

import { passwordChallenge } from "@/lib/authentication";
import { isBotRequest } from "@/lib/bot-check";
import { CHAT_LIMITS } from "@/lib/chat/limits";
import { isChatLive } from "@/sanity/lib/queries/chat-assistant";

const leadSchema = z.object({
  email: z.string().trim().email().max(CHAT_LIMITS.leadEmail),
  name: z.string().trim().max(CHAT_LIMITS.leadName).optional(),
  teamContext: z.string().trim().max(CHAT_LIMITS.leadContext).optional(),
  route: z.string().trim().max(CHAT_LIMITS.pathname).optional(),
  conversationSummary: z.string().trim().max(CHAT_LIMITS.leadSummary).optional(),
  honeypot: z.string().max(0).optional(),
});

const SENT_MESSAGE =
  "Request sent with a summary of this chat. The team will reply by email.";
const FAILED_MESSAGE = "Your request was not sent. Use the contact page instead.";
// Says what happened: a visitor may have typed a real address.
const DEMO_MESSAGE =
  "This is a demo site, so nothing was sent. On a live site this request goes to the sales team with a summary of the chat.";

// A demo request goes out by email (the same Resend variables as the Form section):
// a visitor's contact details are never written to the dataset.
export async function POST(request: Request) {
  const challenge = passwordChallenge(request);
  if (challenge) return challenge;

  // The form belongs to the chat: no key or the Studio switch off, and it takes nothing.
  if (!(await isChatLive())) {
    return Response.json({ error: FAILED_MESSAGE }, { status: 503 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot and BotID: succeed silently so bots don't learn about the trap.
  if ((json as { honeypot?: unknown } | null)?.honeypot) {
    return Response.json({ message: SENT_MESSAGE });
  }

  const parsed = leadSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Enter a valid work email." }, { status: 400 });
  }

  if (await isBotRequest()) return Response.json({ message: SENT_MESSAGE });

  // A showcase with no sales inbox: the form completes and says it is a demo.
  if (process.env.CHAT_DEMO_FORM === "true") {
    return Response.json({ message: DEMO_MESSAGE });
  }

  const { email, name, teamContext, route, conversationSummary } = parsed.data;
  const apiKey = process.env.RESEND_API_KEY;
  const recipientEmail = process.env.CONTACT_FORM_RECIPIENT_EMAIL;
  const fromEmail = process.env.CONTACT_FORM_FROM_EMAIL;

  if (!apiKey || !recipientEmail || !fromEmail) {
    console.error(
      "Chat demo request not sent: RESEND_API_KEY, CONTACT_FORM_RECIPIENT_EMAIL or CONTACT_FORM_FROM_EMAIL is missing.",
    );

    return Response.json({ error: FAILED_MESSAGE }, { status: 503 });
  }

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from: fromEmail,
      to: recipientEmail,
      replyTo: email,
      subject: `Demo request from the site chat: ${name || email}`,
      text: [
        name ? `Name: ${name}` : "",
        `Email: ${email}`,
        `Asked on: ${route || "/"}`,
        teamContext ? `Team: ${teamContext}` : "",
        conversationSummary ? `\nConversation summary:\n${conversationSummary}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });

    if (error) throw new Error(error.message);

    return Response.json({ message: SENT_MESSAGE });
  } catch (error) {
    console.error("Chat demo request email failed:", error);

    return Response.json({ error: FAILED_MESSAGE }, { status: 502 });
  }
}
