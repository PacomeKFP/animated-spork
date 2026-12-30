import { type PointerEvent, type RefObject, useRef } from "react";
import type { CvDocument } from "@/lib/cv";
import { type Cible, chercherDepot, type Depot, deposer, etirer, glisser } from "@/lib/deplacement";
import type { Modifier } from "@/lib/edition";
import { suivrePointeur } from "@/lib/saisie";

export const trouver = (page: HTMLElement, { rubrique, bloc }: Cible) =>
  page.querySelector<HTMLElement>(`section[data-rubrique="${rubrique}"]${bloc ? ` [data-bloc="${bloc}"]` : ""}`);

const placer = (objet: HTMLElement | null, x: number, y: number) => {
  if (objet) objet.style.transform = `translate(${x}px, ${y}px)`;
};

function montrer(marque: HTMLElement | null, depot: Depot | null) {
  if (!marque) return;
  marque.hidden = !depot;
  if (!depot) return;
  marque.style.width = `${depot.l}px`;
  marque.style.height = `${depot.h ?? 4}px`;
  placer(marque, depot.x, depot.h ? depot.y : depot.y - 2);
}

type Zones = { page: HTMLElement; objet: HTMLElement; cible: Cible; modifier: Modifier };

function porterLibre({ page, objet, cible, modifier }: Zones, depart: PointerEvent) {
  const { clientX, clientY } = depart;
  const part = 100 / page.offsetWidth;
  return {
    bouger: (x: number, y: number) => placer(objet, x - clientX, y - clientY),
    lacher: (x: number, y: number) => modifier(glisser(cible.rubrique, (x - clientX) * part, (y - clientY) * part)),
    finir: () => objet.style.removeProperty("transform"),
  };
}

function etirerLibre({ page, objet, cible, modifier }: Zones, depart: PointerEvent) {
  const largeur = objet.offsetWidth;
  return {
    bouger: (x: number) => {
      objet.style.width = `${Math.max(40, largeur + x - depart.clientX)}px`;
    },
    lacher: (x: number) => modifier(etirer(cible.rubrique, ((x - depart.clientX) * 100) / page.offsetWidth)),
    finir: () => {},
  };
}

function porterBloc({ page, objet, cible, modifier }: Zones, marque: HTMLElement | null, etiquette: HTMLElement | null) {
  let vise: Depot | null = null;
  objet.style.opacity = "0.35";
  if (etiquette) etiquette.textContent = objet.querySelector("h4, h3, li, p")?.textContent || "Bloc";
  return {
    bouger: (x: number, y: number) => {
      vise = chercherDepot(page, cible, x, y);
      montrer(marque, vise);
      if (etiquette) etiquette.hidden = false;
      placer(etiquette, x + 14, y + 10);
    },
    lacher: () => {
      const recette = vise && deposer(cible, vise);
      if (recette) modifier(recette);
    },
    finir: () => {
      objet.style.removeProperty("opacity");
      montrer(marque, null);
      if (etiquette) etiquette.hidden = true;
    },
  };
}

export function useDeplacement(cv: CvDocument, modifier: Modifier, feuille: RefObject<HTMLElement | null>) {
  const marque = useRef<HTMLDivElement>(null);
  const etiquette = useRef<HTMLDivElement>(null);
  const suivre = (cible: Cible, depart: PointerEvent, preparer: (zones: Zones) => Parameters<typeof suivrePointeur>[2]) => {
    const page = feuille.current;
    const objet = page && trouver(page, cible);
    if (!objet) return;
    depart.preventDefault();
    suivrePointeur(depart, page.closest("[data-defile]"), preparer({ page, objet, cible, modifier }));
  };
  const estLibre = ({ rubrique, bloc }: Cible) => !bloc && cv.sections.find(({ id }) => id === rubrique)?.place === "libre";
  const saisir = (cible: Cible) => (depart: PointerEvent) =>
    suivre(cible, depart, (zones) => (estLibre(cible) ? porterLibre(zones, depart) : porterBloc(zones, marque.current, etiquette.current)));
  const etirement = (cible: Cible) => (depart: PointerEvent) => suivre(cible, depart, (zones) => etirerLibre(zones, depart));
  return { marque, etiquette, saisir, etirer: etirement, estLibre };
}
