import type { Cible } from "@/import/document";
import type { Plage } from "@/import/matrices";
import { mesurerMots } from "@/lib/releve";
import { textesDe } from "@/lib/selection";

const LARGEUR = 794;
export const EN_POINTS = 595.28 / LARGEUR;

export type Rang = { x: number; fin: number; y: number; mot: string };
/** Une icône affichée : son cadre, et le dessin qu'il contient. */
export type Illustration = { cadre: Plage; encre: Plage };
/** Un texte affiché : le coin de son bloc, et les lignes de chacun de ses paragraphes. */
export type Pose = {
  gauche: number;
  droite: number;
  haut: number;
  bas: number;
  paragraphes: { gauche: number; haut: number; rangs: Rang[]; icone?: Illustration }[];
};

export function lireRangs(zone: Element, origine: DOMRect): Rang[] {
  const rangs: Rang[] = [];
  for (const { texte, x, y, taille, l } of mesurerMots(textesDe(zone), origine)) {
    const dernier = rangs.at(-1);
    const [debut, fin, hauteur] = [x, x + l, y].map((valeur) => valeur * EN_POINTS);
    if (dernier && Math.abs(dernier.y - hauteur) < 0.6 * taille * EN_POINTS) dernier.fin = Math.max(dernier.fin, fin);
    else rangs.push({ x: debut, fin, y: hauteur, mot: texte });
  }
  return rangs;
}

const SELECTEURS: Record<string, string> = { titre: ":scope > h4 > span", lieu: ":scope > .lieu > span" };
const BLOCS: Record<string, string> = { titre: ":scope > h4", lieu: ":scope > .lieu", lignes: ":scope > .lignes", nues: ":scope > .lignes" };

export function trouver(feuille: HTMLElement, { champ }: Cible, datesSurLieu: boolean) {
  const [tete, ...suite] = champ.split(".");
  if (tete === "entete") {
    const bloc = feuille.querySelector(`header .${suite[0]}`);
    return { bloc, zones: suite[0] === "coordonnees" ? [...(bloc?.querySelectorAll(".coordonnee") ?? [])] : [bloc] };
  }
  if (suite.length === 1) {
    const bloc = feuille.querySelector(`[data-rubrique="${tete}"] > h3`);
    return { bloc, zones: [bloc] };
  }
  const etape = feuille.querySelector(`[data-bloc="${suite[0]}"]`);
  const nom = suite[1];
  if (nom === "dates" || nom === "droite") {
    const bloc = etape?.querySelector((nom === "dates") === datesSurLieu ? ":scope > .lieu > time" : ":scope > h4 > time") ?? null;
    return { bloc, zones: [bloc] };
  }
  const bloc = etape?.querySelector(BLOCS[nom]) ?? null;
  const lignes = [...(bloc?.children ?? [])].filter((ligne) => ligne.tagName !== "LI" || (nom === "nues") === ligne.hasAttribute("data-nue"));
  return { bloc, zones: nom in SELECTEURS ? [etape?.querySelector(SELECTEURS[nom]) ?? null] : lignes };
}

/** Place d'un élément depuis le coin de la page, en points. */
const situerDepuis = (origine: DOMRect) => (element: Element) => {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  const [gauche, droite] = [left, right].map((x) => (x - origine.left) * EN_POINTS);
  const [haut, bas] = [top, bottom].map((y) => (y - origine.top) * EN_POINTS);
  return { gauche, droite, haut, bas };
};

function illustrer(zone: Element, situer: ReturnType<typeof situerDepuis>): Illustration | undefined {
  const mesurer = (element: Element): Plage => {
    const { gauche: x, droite, haut: y, bas } = situer(element);
    return { x, y, l: droite - x, h: bas - y };
  };
  const [cadre, encre] = [zone.querySelector(".icone"), zone.querySelector(".icone path")];
  return cadre && encre ? { cadre: mesurer(cadre), encre: mesurer(encre) } : undefined;
}

/** Place à l'écran, en points, de chaque texte repris du fichier. */
export function lirePoses(feuille: HTMLElement, cibles: Cible[], datesSurLieu: boolean): Map<string, Pose> {
  const origine = feuille.getBoundingClientRect();
  const situer = situerDepuis(origine);
  const poses = new Map<string, Pose>([["entete", { ...situer(feuille.querySelector("header") as HTMLElement), paragraphes: [] }]]);
  for (const cible of cibles) {
    const { bloc, zones } = trouver(feuille, cible, datesSurLieu);
    const lire = (zone: Element) => ({ ...situer(zone), rangs: lireRangs(zone, origine), icone: illustrer(zone, situer) });
    if (bloc) poses.set(cible.champ, { ...situer(bloc), paragraphes: zones.filter((zone) => !!zone).map(lire) });
  }
  return poses;
}
