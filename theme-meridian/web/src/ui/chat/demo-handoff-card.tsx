"use client";

import clsx from "clsx";
import { CircleCheck } from "lucide-react";
import { useState } from "react";

import type { DemoHandoffOutput } from "@/lib/chat/types";

import { CardShell, CardTitle } from "./card-parts";
import { CHAT_LEAD_ENDPOINT, PRIMARY_PILL_CLASS } from "./constants";

const FIELD_CLASS =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-16 text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 md:text-14";
const FALLBACK_ERROR = "Your request was not sent. Try again.";

export const DemoHandoffCard = ({ data }: { data: DemoHandoffOutput }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch(CHAT_LEAD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: email.trim(),
          teamContext: data.teamContext || undefined,
          route: data.route,
          conversationSummary: data.conversationSummary,
          honeypot,
        }),
      });
      const result = (await response.json()) as { message?: string; error?: string };

      if (response.ok && result.message) setConfirmation(result.message);
      else setError(result.error || FALLBACK_ERROR);
    } catch {
      setError(FALLBACK_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CardShell label="Book a demo">
      <CardTitle>{data.heading}</CardTitle>
      <p className="text-12 text-muted-foreground">{data.description}</p>
      {data.teamContext && (
        <p className="text-12 text-muted-foreground">
          <span className="font-medium text-foreground">Your team:</span>{" "}
          {data.teamContext}
        </p>
      )}

      {confirmation ? (
        <output className="flex items-start gap-2 text-14 text-foreground">
          <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          {confirmation}
        </output>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name (optional)"
            aria-label="Name (optional)"
            autoComplete="name"
            className={FIELD_CLASS}
          />
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Work email"
            aria-label="Work email"
            autoComplete="email"
            className={FIELD_CLASS}
          />
          <input
            type="text"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="hidden"
          />
          {error && (
            <p role="alert" className="text-12 text-destructive">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className={clsx(PRIMARY_PILL_CLASS, "h-9 w-full px-4")}
          >
            {isSubmitting ? "Sending" : "Book free demo"}
          </button>
        </form>
      )}
    </CardShell>
  );
};
