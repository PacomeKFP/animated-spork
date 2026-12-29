import { cn } from "cn";
import type { CSSProperties } from "react";
import Ornement from "@/components/cv/Ornement";
import Couleur from "@/components/themes/Couleur";
import { Bascule, Choix, Curseur } from "@/components/ui/champs";
import { DECORS } from "@/lib/decors";
import { enOptions } from "@/lib/options";
import { FORMES_DE_THEME, type Style } from "@/lib/styles";

type Props = { style: Style; changer: (morceau: Partial<Style>) => void };

function Vignette({ cle, style, choisir }: { cle: string; style: Style; choisir: () => void }) {
  const actif = style.ornement === cle;
  const place = cle === "lisere" ? "haut-gauche" : "haut-droite";
  const variables = { "--accent": style.accent, "--papier-cv": style.papier, background: style.papier, containerType: "inline-size" } as CSSProperties;
  return (
    <button type="button" aria-pressed={actif} onClick={choisir} className="group text-center text-[0.8125rem]">
      <span
        className={cn(
          "relative mb-1 block aspect-[4/3] overflow-hidden rounded-xl text-[6px] ring-1 ring-trait transition group-hover:shadow-douce",
          actif && "ring-3 ring-argile",
        )}
        style={variables}
      >
        <Ornement style={{ ...style, ornement: cle, place, decorTaille: 2.2, decorOpacite: 0, decorDouble: false }} />
      </span>
      {DECORS[cle].nom}
    </button>
  );
}

export default function Decor({ style, changer }: Props) {
  const { ornement, place, decorTaille, decorOpacite, decorCouleur, decorDouble, accent } = style;
  const choisir = (cle: string) => changer({ ornement: cle, decorOpacite: 0, ...(cle === "lisere" && { place: "haut-gauche" }) });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5">
        {Object.keys(DECORS).map((cle) => (
          <Vignette key={cle} cle={cle} style={style} choisir={() => choisir(cle)} />
        ))}
      </div>
      {ornement !== "aucun" && (
        <>
          <Couleur nom="Couleur du décor" valeur={decorCouleur || accent} changer={(couleur) => changer({ decorCouleur: couleur })} />
          {ornement !== "cadre" && (
            <Choix nom="Position" valeur={place} options={enOptions(FORMES_DE_THEME.place.choix)} changer={(choix) => changer({ place: choix })} />
          )}
          <Curseur nom="Taille" min={0.4} max={2.6} valeur={decorTaille} changer={(valeur) => changer({ decorTaille: valeur })} />
          <Curseur
            nom="Intensité"
            min={0.05}
            max={1}
            valeur={decorOpacite || DECORS[ornement].opacite}
            changer={(valeur) => changer({ decorOpacite: valeur })}
          />
          {DECORS[ornement].traces && <Bascule nom="Répéter dans le coin opposé" actif={decorDouble} changer={(choix) => changer({ decorDouble: choix })} />}
        </>
      )}
    </div>
  );
}
