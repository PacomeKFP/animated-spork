import type { CSSProperties } from "react";
import { DECORS, opposer, placer } from "@/lib/decors";
import type { Style } from "@/lib/styles";

const COTE = 27.7;
const EPAISSEUR = 1.7;

function Coin({ style, place }: { style: Style; place: string }) {
  const { traces = [], opacite } = DECORS[style.ornement];
  const teinter = (force: number) => `color-mix(in srgb, var(--decor) ${Math.round((style.decorOpacite || opacite) * force * 100)}%, transparent)`;
  const [vertical, horizontal] = place.split("-");
  const cote = `${COTE * style.decorTaille}cqw`;
  return (
    <i
      aria-hidden
      className="ornement"
      style={{ [vertical === "bas" ? "bottom" : "top"]: 0, [horizontal === "gauche" ? "left" : "right"]: 0, width: cote, height: cote }}
    >
      {traces.map((trace) => {
        const { forme, force, cadre } = placer(trace, place);
        const peau = forme === "anneau" ? { border: `${EPAISSEUR * style.decorTaille}cqw solid ${teinter(force)}` } : { background: teinter(force) };
        return <i key={trace.join()} style={{ ...cadre, ...peau }} />;
      })}
    </i>
  );
}

function Bord({ style }: { style: Style }) {
  const couleur = `color-mix(in srgb, var(--decor) ${Math.round((style.decorOpacite || 1) * 100)}%, transparent)`;
  if (style.ornement === "cadre") return <i aria-hidden className="ornement" style={{ inset: "1.1em", border: `${style.decorTaille}px solid ${couleur}` }} />;
  const cote = style.place.endsWith("gauche") ? "left" : "right";
  return <i aria-hidden className="ornement" style={{ top: 0, bottom: 0, [cote]: 0, width: `${0.9 * style.decorTaille}em`, background: couleur }} />;
}

export default function Ornement({ style }: { style: Style }) {
  if (!DECORS[style.ornement] || style.ornement === "aucun") return null;
  const variables = { "--decor": style.decorCouleur || "var(--accent)" } as CSSProperties;
  return (
    <div aria-hidden className="decor" style={variables}>
      {DECORS[style.ornement].traces ? <Coin style={style} place={style.place} /> : <Bord style={style} />}
      {style.decorDouble && DECORS[style.ornement].traces && <Coin style={style} place={opposer(style.place)} />}
    </div>
  );
}
