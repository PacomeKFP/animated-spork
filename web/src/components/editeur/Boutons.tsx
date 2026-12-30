import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Italic, Underline } from "lucide-react";
import type { ReactNode } from "react";
import Encre from "@/components/editeur/Encre";
import { ALIGNEMENTS, type Alignement, type Lettre } from "@/lib/lettre";

const ICONES: Record<Alignement, typeof AlignLeft> = { gauche: AlignLeft, centre: AlignCenter, droite: AlignRight, justifie: AlignJustify };

type PropsBouton = { nom: string; actif?: boolean; agir: () => void; children: ReactNode };
export const Bouton = ({ nom, actif, agir, children }: PropsBouton) => (
  <button
    type="button"
    aria-label={nom}
    title={nom}
    aria-pressed={actif}
    onMouseDown={(evenement) => evenement.preventDefault()}
    onClick={agir}
    className="grid size-8 flex-none place-items-center rounded-full transition hover:bg-voile aria-pressed:bg-lilas-pale aria-pressed:text-lilas-encre [&_svg]:size-4"
  >
    {children}
  </button>
);

type PropsReglage = { etat: Lettre; regler: (morceau: Lettre) => void };

export function Styles({ etat, regler }: PropsReglage) {
  return (
    <>
      <Bouton nom="Gras" actif={etat.gras} agir={() => regler({ gras: !etat.gras })}>
        <Bold />
      </Bouton>
      <Bouton nom="Italique" actif={etat.italique} agir={() => regler({ italique: !etat.italique })}>
        <Italic />
      </Bouton>
      <Bouton nom="Souligné" actif={etat.souligne} agir={() => regler({ souligne: !etat.souligne })}>
        <Underline />
      </Bouton>
      <Encre valeur={etat.couleur ?? "#1d2628"} changer={(couleur) => regler({ couleur })} />
    </>
  );
}

export function Alignements({ etat, regler }: PropsReglage) {
  return (Object.keys(ICONES) as Alignement[]).map((aligne) => {
    const Icone = ICONES[aligne];
    return (
      <Bouton key={aligne} nom={ALIGNEMENTS[aligne]} actif={etat.aligne === aligne} agir={() => regler({ aligne })}>
        <Icone />
      </Bouton>
    );
  });
}
