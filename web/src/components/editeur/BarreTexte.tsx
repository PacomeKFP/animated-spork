import { cn } from "cn";
import { List, RemoveFormatting, Superscript } from "lucide-react";
import { type RefObject, useEffect, useState } from "react";
import { Alignements, Bouton, Styles } from "@/components/editeur/Boutons";
import LienTexte from "@/components/editeur/LienTexte";
import Paragraphe from "@/components/editeur/Paragraphe";
import Selecteur from "@/components/ui/choix";
import Nombre from "@/components/ui/nombre";
import { useMiseEnForme, useVisee, type Visee } from "@/lib/cible";
import type { CvDocument } from "@/lib/cv";
import type { Edition } from "@/lib/edition";
import { effacer, lireReglage } from "@/lib/forme";
import { type Lettre, ROLES, type Role } from "@/lib/lettre";
import { POLICES, type Police } from "@/lib/polices";
import type { Marques } from "@/lib/riche";

const LETTRES = Object.entries(POLICES).map(([cle, nom]) => ({ cle, nom, icone: <span style={{ fontFamily: `"CV ${cle}"`, fontSize: "1.1rem" }}>Aa</span> }));
const REPETES: Role[] = ["rubrique", "intitule", "dates", "lieu", "texte", "puces"];
const RACCOURCIS = { b: "gras", i: "italique", u: "souligne" } as const;

function useRaccourcis(page: RefObject<HTMLElement | null>, basculer: (nom: "gras" | "italique" | "souligne") => void) {
  useEffect(() => {
    const frapper = (evenement: KeyboardEvent) => {
      const nom = (evenement.ctrlKey || evenement.metaKey) && RACCOURCIS[evenement.key.toLowerCase() as keyof typeof RACCOURCIS];
      if (!nom || !page.current?.contains(document.activeElement)) return;
      evenement.preventDefault();
      basculer(nom);
    };
    document.addEventListener("keydown", frapper);
    return () => document.removeEventListener("keydown", frapper);
  });
}

function Portee({ role, partout, etendre }: { role: Role; partout: boolean; etendre: (partout: boolean) => void }) {
  if (!REPETES.includes(role)) return null;
  return (
    <button
      type="button"
      aria-pressed={partout}
      onMouseDown={(evenement) => evenement.preventDefault()}
      onClick={() => etendre(!partout)}
      className="h-8 flex-none rounded-full px-3 text-[0.8125rem] text-douce ring-1 ring-trait transition hover:bg-voile aria-pressed:bg-argile-pale aria-pressed:text-argile-encre"
    >
      Régler tous {ROLES[role]}
    </button>
  );
}

const Trait = () => <span className="mx-0.5 h-5 w-px flex-none bg-trait" />;
type PropsLettres = { cv: CvDocument; etat: Lettre; regler: (morceau: Lettre) => void; revenir: () => void };

/** Police et taille : les points affichés tiennent compte de la taille générale du thème. */
function Lettres({ cv: { style }, etat, regler, revenir }: PropsLettres) {
  const echelle = style.taille ?? 1;
  const changer = (taille: number) => regler({ taille: Math.round((taille / echelle) * 100) / 100 });
  return (
    <>
      <Selecteur
        compact
        nom="Police"
        valeur={etat.police ?? style.police}
        options={LETTRES}
        changer={(police) => regler({ police: police as Police })}
        className="w-38"
      />
      <Nombre nom="Taille en points" min={4} max={72} valeur={Math.round((etat.taille ?? 9) * echelle * 10) / 10} changer={changer} valide={revenir} />
    </>
  );
}

type PropsPassage = { surTexte: (changer: (marques: Marques) => Marques) => boolean; nettoyer: () => void };

function Passage({ surTexte, nettoyer }: PropsPassage) {
  const elever = () => surTexte(({ e, ...marques }) => (e === undefined ? { ...marques, e: "" } : marques));
  const lier = (adresse: string) => surTexte((marques) => ({ ...marques, a: adresse || undefined }));
  return (
    <>
      <LienTexte lier={lier} />
      <Bouton nom="Exposant" agir={elever}>
        <Superscript />
      </Bouton>
      <Bouton nom="Effacer la mise en forme" agir={nettoyer}>
        <RemoveFormatting />
      </Bouton>
    </>
  );
}

const CADRE = "carte flex flex-wrap items-center gap-1 rounded-3xl! px-2 py-1.5 transition-opacity";
const reglageDe = (cv: CvDocument, visee: Visee | null) => (visee ? lireReglage(cv, visee.champ) : {});

export default function BarreTexte({ page, edition: { cv, modifier } }: { page: RefObject<HTMLElement | null>; edition: Edition }) {
  const visee = useVisee(page, cv);
  const [partout, etendre] = useState(false);
  const { appliquer, surTexte, revenir, basculer } = useMiseEnForme(page, visee, modifier);
  const etat = visee?.etat ?? {};
  const regler = (morceau: Lettre) => appliquer(morceau, partout && !!visee && REPETES.includes(visee.role));
  useRaccourcis(page, (nom) => regler({ [nom]: !etat[nom] }));
  const nettoyer = () => surTexte(() => ({})) || (visee && modifier(effacer(visee.champ)));
  return (
    <div role="toolbar" aria-label="Mise en forme du texte" inert={!visee} className={cn(CADRE, !visee && "opacity-55")}>
      <Lettres cv={cv} etat={etat} regler={regler} revenir={revenir} />
      <Trait />
      <Styles etat={etat} regler={regler} />
      <Trait />
      <Alignements etat={etat} regler={regler} />
      {visee?.role === "puces" && (
        <Bouton nom="Puce devant la ligne" agir={basculer}>
          <List />
        </Bouton>
      )}
      <Paragraphe lettre={reglageDe(cv, visee)} interligne={etat.interligne ?? 1.4} regler={regler} />
      <Trait />
      <Passage surTexte={surTexte} nettoyer={nettoyer} />
      {visee && <Portee role={visee.role} partout={partout} etendre={etendre} />}
    </div>
  );
}
