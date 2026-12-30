import { type RefObject, type SyntheticEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Cible } from "@/lib/deplacement";
import type { Edition, Modifier } from "@/lib/edition";
import { glisserDepuis, relever } from "@/lib/glissement";
import { trouver } from "@/lib/transport";

function reperer(element: EventTarget): Cible | null {
  const rubrique = element instanceof Element && element.closest<HTMLElement>("section[data-rubrique]");
  if (!rubrique) return null;
  return { rubrique: rubrique.dataset.rubrique as string, bloc: element.closest<HTMLElement>("[data-bloc]")?.dataset.bloc };
}

/** Fait glisser les blocs vers leur nouvelle place quand le CV change. */
export function useGlissement({ cv, modifier }: Edition, feuille: RefObject<HTMLElement | null>): Modifier {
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

export function useSurvol({ cv }: Edition, cadre: RefObject<HTMLElement | null>) {
  const [cible, setCible] = useState<Cible | null>(null);
  const outils = useRef<HTMLDivElement>(null);
  const coin = useRef<HTMLButtonElement>(null);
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
    if (coin.current)
      coin.current.style.transform = `translate(calc(${bloc.right - page.left}px - 50%), calc(${bloc.top + bloc.height / 2 - page.top}px - 50%))`;
  }, [cible, cv, cadre]);
  return { cible, outils, coin, viser, quitter: () => setCible(null) };
}

/** Part de la taille demandée une fois le texte réduit pour tenir sur une page. */
export function useReduction({ cv }: Edition, feuille: RefObject<HTMLElement | null>) {
  const [part, setPart] = useState(1);
  useEffect(() => {
    const image = requestAnimationFrame(() => {
      const affichee = Number(feuille.current?.style.getPropertyValue("--taille")) || 1;
      setPart(affichee / (cv.style.taille ?? 1));
    });
    return () => cancelAnimationFrame(image);
  }, [cv, feuille]);
  return part;
}

const commander = ({ key, shiftKey }: KeyboardEvent, { annuler, refaire }: Edition) => {
  const touche = `${shiftKey ? "Maj" : ""}${key.toLowerCase()}`;
  return { z: annuler, y: refaire, Majz: refaire }[touche];
};

/** Ctrl+Z et Ctrl+Y sur tout le CV, hors d'un texte en cours de frappe. */
export function useHistorique(edition: Edition) {
  useEffect(() => {
    const frapper = (evenement: KeyboardEvent) => {
      const agir = evenement.ctrlKey || evenement.metaKey ? commander(evenement, edition) : undefined;
      if (!agir || document.activeElement?.closest("input, textarea, [contenteditable]")) return;
      evenement.preventDefault();
      agir();
    };
    document.addEventListener("keydown", frapper);
    return () => document.removeEventListener("keydown", frapper);
  }, [edition]);
}
