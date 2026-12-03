import { DocSection, Mono } from "../primitives";

export const OverviewSection = () => (
  <DocSection
    id="overview"
    number="/0"
    title="Overview & Brand"
    intro="The visual language behind Greenward — read from the app.css source, never hand-copied."
  >
    <div className="max-w-2xl space-y-4 text-14 leading-relaxed text-muted-foreground">
      <p>
        A calm, high-contrast marketing system built on the Radix{" "}
        <strong className="text-foreground">Sage + Grass</strong> palette and an editorial
        type pairing: <strong className="text-foreground">Instrument Serif</strong> for
        display headings, <strong className="text-foreground">Plus Jakarta Sans</strong>{" "}
        for UI and copy, and <strong className="text-foreground">JetBrains Mono</strong>{" "}
        for data figures. Generous whitespace, a 96px vertical section rhythm, crisp sage
        hairlines, and focused grass-green accents carry the visual hierarchy.
      </p>
      <p>
        Colour, type, spacing, radius and elevation are defined as design tokens in{" "}
        <Mono>web/src/styles/app.css</Mono>. This page reads those tokens from the{" "}
        <Mono>app.css</Mono> source, so it always reflects the real system — add a token
        and it appears here automatically.
      </p>
    </div>
  </DocSection>
);
