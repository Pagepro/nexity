import { Resend } from "resend";
import { z } from "zod";

const leadSchema = z.object({
  email: z.string().trim().email("Please enter a valid work email.").max(254),
  name: z.string().trim().max(120).optional(),
  teamContext: z.string().trim().max(240).optional(),
  route: z.string().trim().max(200).optional(),
  conversationSummary: z.string().trim().max(2000).optional(),
});

// Deliver chat demo leads via Resend (never store visitor PII in a public Sanity dataset).
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = leadSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address." },
        { status: 400 },
      );
    }

    const { email, name, teamContext, route, conversationSummary } = parsed.data;
    const apiKey = process.env.RESEND_API_KEY;
    const recipientEmail = process.env.CONTACT_FORM_RECIPIENT_EMAIL;
    const fromEmail = process.env.CONTACT_FORM_FROM_EMAIL;

    if (!apiKey || !recipientEmail || !fromEmail) {
      if (process.env.NODE_ENV === "production") {
        console.error("[/api/chat/lead] Missing Resend environment variables");
        return Response.json(
          {
            error: "Could not send your request right now. Please try our contact page.",
          },
          { status: 503 },
        );
      }

      console.warn(
        "[/api/chat/lead] Resend env vars not set in dev — skipping email delivery (no PII written to Sanity).",
      );
      return Response.json(
        {
          saved: true,
          deliveredVia: "dev-noop",
          message:
            "You're all set — we've received your walkthrough request with your conversation summary attached and will reach out shortly.",
        },
        { status: 200 },
      );
    }

    await new Resend(apiKey).emails.send({
      from: fromEmail,
      to: recipientEmail,
      replyTo: email,
      subject: `Greenward Concierge demo request${teamContext ? ` — ${teamContext}` : ""}`,
      text: [
        name ? `Name: ${name}` : "",
        `Email: ${email}`,
        `Page: ${route || "/"}`,
        teamContext ? `Focus: ${teamContext}` : "",
        conversationSummary ? `\nConversation summary:\n${conversationSummary}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });

    return Response.json(
      {
        saved: true,
        deliveredVia: "resend",
        message:
          "You're all set — our team received your walkthrough request with your conversation summary attached and will follow up shortly.",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("[/api/chat/lead] error:", error);
    return Response.json(
      { error: "Could not send your request right now. Please try again." },
      { status: 500 },
    );
  }
}
