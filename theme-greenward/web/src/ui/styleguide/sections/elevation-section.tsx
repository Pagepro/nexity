import { DocSection, Mono } from "../primitives";
import { SHADOW_META } from "../token-metadata";
import { DesignTokensModel, tokensByNames } from "../use-design-tokens";

export const ElevationSection = ({ tokens }: { tokens: DesignTokensModel }) => {
  const shadows = tokensByNames(
    tokens,
    SHADOW_META.map((entry) => entry.name),
  );

  return (
    <DocSection
      id="elevation"
      number="/4"
      title="Elevation & Depth"
      intro="Depth comes from soft forest-tinted shadow tokens for focal cards and product stages, paired with crisp 1px Sage borders."
    >
      <div className="rounded-2xl bg-muted/50 p-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {shadows.map((token) => {
            const meta = SHADOW_META.find((entry) => entry.name === token.short);
            return (
              <div key={token.name}>
                <div
                  className="h-24 rounded-xl bg-background"
                  style={{ boxShadow: token.value }}
                />
                <Mono className="mt-4 block">{token.short}</Mono>
                {meta && (
                  <span className="mt-1 block text-12 text-muted-foreground">
                    {meta.usage}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-6 max-w-2xl text-12 text-muted-foreground">
        Resting cards rely on a single <Mono>1px border-border</Mono>; elevated dark focal
        cards use <Mono>shadow-focal</Mono> and product preview frames use{" "}
        <Mono>shadow-stage</Mono>.
      </p>
    </DocSection>
  );
};
