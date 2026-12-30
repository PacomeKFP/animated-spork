import { type RefObject, useEffect, useState } from "react";
import type { CvDocument } from "@/lib/cv";
import type { Modifier } from "@/lib/edition";
import { type Cible, enMarques, regler, reglerPartout, surPassage } from "@/lib/forme";
import type { Alignement, Lettre, Role } from "@/lib/lettre";
import type { Police } from "@/lib/polices";
import { viser } from "@/lib/redaction";
import type { Marques } from "@/lib/riche";
import { type Bornes, choisir, lireSelection, marquer } from "@/lib/selection";
import { valider } from "@/lib/zone";

export type Visee = Cible & { etat: Lettre };

const PAGE = 595.28;
const CALAGES: Record<string, Alignement> = { center: "centre", right: "droite", end: "droite", justify: "justifie" };
const BLOC = "li, p, h1, h2, h3, h4, time, address, .disponibilite";

const enHexa = (couleur: string) =>
  `#${(couleur.match(/[\d.]+/g) ?? ["0", "0", "0"])
    .slice(0, 3)
    .map((canal) =>
      Math.round(Number(canal) * (couleur.startsWith("color(") ? 255 : 1))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** Mise en forme visible à l'endroit du curseur, en points sur la page A4. */
function lireEtat(zone: HTMLElement, noeud: Node | null): Lettre {
  const feuille = zone.closest<HTMLElement>(".feuille") as HTMLElement;
  const element = noeud && zone.contains(noeud) ? (noeud instanceof Element ? noeud : (noeud.parentElement as Element)) : zone;
  const lettre = getComputedStyle(element);
  const bloc = getComputedStyle(element.closest(BLOC) ?? zone);
  const point = (feuille.offsetWidth / PAGE) * Number(feuille.style.getPropertyValue("--taille"));
  const taille = Number.parseFloat(lettre.fontSize);
  return {
    police: /CV ([\w-]+)/.exec(lettre.fontFamily)?.[1] as Police,
    taille: Math.round((taille / point) * 10) / 10,
    couleur: enHexa(lettre.color),
    gras: Number(lettre.fontWeight) >= 600,
    italique: lettre.fontStyle === "italic",
    souligne: `${lettre.textDecorationLine}${bloc.textDecorationLine}`.includes("underline"),
    aligne: CALAGES[bloc.justifyContent === "center" ? "center" : bloc.textAlign] ?? "gauche",
    interligne: Math.round((Number.parseFloat(bloc.lineHeight) / Number.parseFloat(bloc.fontSize)) * 100) / 100,
  };
}

function decrire({ zone, debut, fin }: { zone: HTMLElement } & Bornes): Visee {
  const { champ = "", role = "texte" } = zone.dataset;
  return { champ, role: role as Role, cote: !!zone.closest("aside"), debut, fin, etat: lireEtat(zone, getSelection()?.anchorNode ?? null) };
}

const trouver = (page: HTMLElement | null, champ: string) => page?.querySelector<HTMLElement>(`[data-champ="${CSS.escape(champ)}"]`) ?? null;

function relire(page: HTMLElement | null, avant: Visee): Visee | null {
  const zone = trouver(page, avant.champ);
  return zone && { ...avant, etat: lireEtat(zone, getSelection()?.anchorNode ?? null) };
}

/** Suit le texte en cours de modification, même quand la barre d'outils prend la main. */
export function useVisee(page: RefObject<HTMLElement | null>, cv: CvDocument) {
  const [visee, retenir] = useState<Visee | null>(null);
  useEffect(() => {
    const suivre = () => {
      const lue = lireSelection();
      if (lue && page.current?.contains(lue.zone)) retenir(decrire(lue));
    };
    document.addEventListener("selectionchange", suivre);
    return () => document.removeEventListener("selectionchange", suivre);
  }, [page]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: chaque version du CV peut changer la mise en forme affichée
  useEffect(() => {
    const image = requestAnimationFrame(() => retenir((avant) => avant && relire(page.current, avant)));
    return () => cancelAnimationFrame(image);
  }, [cv, page]);
  return visee;
}

/** Marque les caractères choisis et remet la sélection en place une fois la page redessinée. */
function surPassageChoisi(page: HTMLElement | null, visee: Visee | null, changer: (marques: Marques) => Marques) {
  const zone = visee && trouver(page, visee.champ);
  if (!zone || visee.fin <= visee.debut) return false;
  marquer(zone, visee, changer);
  viser(visee);
  valider(zone);
  return true;
}

/** Lignes d'une liste touchées par la sélection. */
function lignesChoisies(zone: HTMLElement, { debut, fin }: Bornes) {
  let rang = 0;
  return [...zone.children].filter((ligne): ligne is HTMLElement => {
    const [de, a] = [rang, rang + (ligne.textContent?.length ?? 0)];
    rang = a;
    return ligne instanceof HTMLElement && de <= fin && a >= debut;
  });
}

/** Retire la puce des lignes choisies, ou la remet quand aucune n'en a. */
function basculerPuces(page: HTMLElement | null, visee: Visee | null) {
  const zone = visee && trouver(page, visee.champ);
  if (!visee || zone?.tagName !== "UL") return;
  const lignes = lignesChoisies(zone, visee);
  const nues = lignes.every((ligne) => ligne.hasAttribute("data-nue"));
  for (const ligne of lignes) ligne.toggleAttribute("data-nue", !nues);
  viser(visee);
  valider(zone);
}

export function useMiseEnForme(page: RefObject<HTMLElement | null>, visee: Visee | null, modifier: Modifier) {
  const surTexte = (changer: (marques: Marques) => Marques) => surPassageChoisi(page.current, visee, changer);
  const appliquer = (morceau: Lettre, partout = false) => {
    if (!visee) return;
    const longueur = trouver(page.current, visee.champ)?.textContent?.length ?? 0;
    const partiel = visee.fin - visee.debut < longueur && surPassage(morceau);
    if (partout) modifier(reglerPartout(visee, morceau));
    else if (!partiel || !surTexte(enMarques(morceau))) modifier(regler(visee.champ, morceau));
  };
  const revenir = () => {
    const zone = visee && trouver(page.current, visee.champ);
    zone?.focus();
    if (zone) choisir(zone, visee);
  };
  return { appliquer, surTexte, revenir, basculer: () => basculerPuces(page.current, visee) };
}
