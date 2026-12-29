import { cn } from "cn";
import { type RefObject, type SyntheticEvent, useLayoutEffect, useRef, useState } from "react";
import Feuille from "@/components/cv/Feuille";
import MiseEnForme from "@/components/editeur/MiseEnForme";
import Poignee from "@/components/editeur/Poignee";
import type { Cible } from "@/lib/deplacement";
import type { Edition, Modifier } from "@/lib/edition";
import { glisserDepuis, relever } from "@/lib/glissement";
import { Redaction } from "@/lib/redaction";
import { trouver, useDeplacement } from "@/lib/transport";

function reperer(element: EventTarget): Cible | null {
  const rubrique = element instanceof Element && element.closest<HTMLElement>("section[data-rubrique]");
  if (!rubrique) return null;
  return { rubrique: rubrique.dataset.rubrique as string, bloc: element.closest<HTMLElement>("[data-bloc]")?.dataset.bloc };
}

function useGlissement({ cv, modifier }: Edition, feuille: RefObject<HTMLElement | null>): Modifier {
  const avant = useRef<ReturnType<typeof relever> | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: chaque nouvelle version du CV peut déplacer des blocs
  useLayoutEffect(() => {
    if (avant.current && feuille.current) glisserDepuis(feuille.current, avant.current);
    avant.current = null;
  }, [cv, feuille]);
  return (recette) => {
    avant.current = feuille.current && relever(feuille.current);
    modifier(recette);
  };
}

function useSurvol({ cv }: Edition, cadre: RefObject<HTMLElement | null>) {
  const [cible, setCible] = useState<Cible | null>(null);
  const outils = useRef<HTMLDivElement>(null);
  const viser = ({ target }: SyntheticEvent) => {
    const trouvee = reperer(target);
    if (trouvee && (trouvee.rubrique !== cible?.rubrique || trouvee.bloc !== cible.bloc)) setCible(trouvee);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: la position suit chaque nouvelle version du CV
  useLayoutEffect(() => {
    const objet = cible && cadre.current && trouver(cadre.current, cible);
    if (!objet || !outils.current || !cadre.current) return;
    const [bloc, page] = [objet.getBoundingClientRect(), cadre.current.getBoundingClientRect()];
    outils.current.style.transform = `translate(calc(${bloc.right - page.left}px - 100%), calc(${bloc.top - page.top}px - 85%))`;
  }, [cible, cv, cadre]);
  return { cible, outils, viser, quitter: () => setCible(null) };
}

type Props = { edition: Edition; suivre?: (rubrique: string) => void; className?: string };

export default function Page({ edition, suivre, className }: Props) {
  const cadre = useRef<HTMLDivElement>(null);
  const feuille = useRef<HTMLElement>(null);
  const deplacer = useGlissement(edition, feuille);
  const { cible, outils, viser, quitter } = useSurvol(edition, cadre);
  const { marque, etiquette, saisir } = useDeplacement(edition.cv, deplacer, feuille);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: suivi du survol pour placer les outils
    <div ref={cadre} className={cn("relative mx-auto w-full", className)} onMouseOver={viser} onMouseLeave={quitter} onFocus={viser}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: ouvre les réglages de la rubrique touchée */}
      <div onFocus={({ target }) => suivre?.(target.closest<HTMLElement>("[data-rubrique]")?.dataset.rubrique ?? "")}>
        <Redaction value={edition.modifier}>
          <Feuille ref={feuille} cv={edition.cv} />
        </Redaction>
      </div>
      {cible && (
        <div ref={outils} className="absolute top-0 left-0 z-20">
          <Poignee cible={cible} cv={edition.cv} modifier={deplacer} saisir={saisir(cible)} />
        </div>
      )}
      <div ref={marque} hidden className="pointer-events-none fixed top-0 left-0 z-30 h-1 rounded-full bg-argile" />
      <div ref={etiquette} hidden className="bulle pointer-events-none fixed top-0 left-0 max-w-64 truncate rounded-full! px-4! py-2! text-sm font-medium" />
      <MiseEnForme />
    </div>
  );
}
