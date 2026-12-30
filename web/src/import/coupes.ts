import type { Cible } from "@/import/document";
import { contenu, type Ligne } from "@/import/lignes";
import { trouver } from "@/import/mesures";
import { RETOUR, relire } from "@/lib/riche";
import { marquer, situer } from "@/lib/selection";

type Coupe = { debut: number; fin: number };
export type Reprise = { champ: string; rang: number; texte: string };

const SERRER = [-0.02, -0.04, -0.06, -0.08, -0.1, -0.13, -0.16, -0.2];
const ECARTER = [0.02, 0.05, 0.1, 0.16, 0.24, 0.35, 0.5];

/** Début et fin de chaque ligne du fichier dans le texte recollé, césures comprises. */
function reperer(texte: string, paragraphe: Ligne[]): Coupe[] | null {
  let debut = 0;
  const coupes: Coupe[] = [];
  for (const ligne of paragraphe) {
    const ecrit = contenu(ligne).trim().replace(/-$/, "").toLowerCase();
    const place = texte.toLowerCase().indexOf(ecrit, debut);
    if (place < 0) return null;
    debut = place + ecrit.length;
    coupes.push({ debut: place, fin: debut });
  }
  return coupes;
}

function hauteur(zone: HTMLElement, position: number) {
  const plage = document.createRange();
  const [noeud, rang] = situer(zone, position + 1);
  plage.setStart(noeud, Math.max(0, rang - 1));
  plage.setEnd(noeud, rang);
  return plage.getBoundingClientRect().bottom;
}

/** Écarte les mots d'une ligne, ou les remet comme avant quand « mots » vaut zéro. */
function espacer(zone: HTMLElement, coupe: Coupe, mots: number) {
  marquer(zone, coupe, ({ m: _, ...marques }) => (mots ? { ...marques, m: String(mots) } : marques));
  for (const passage of zone.querySelectorAll<HTMLElement>("[data-marques]")) {
    const { m } = JSON.parse(passage.dataset.marques ?? "{}");
    passage.style.wordSpacing = m ? `${m}em` : "";
  }
}

/** Impose un retour à la ligne après l'espace qui suit la ligne. */
function rompre(zone: HTMLElement, { fin }: Coupe) {
  const [noeud, rang] = situer(zone, fin + 1);
  const retour = document.createElement("br");
  if (noeud instanceof Text && rang < noeud.length) noeud.splitText(rang).before(retour);
  else (noeud as ChildNode).after(retour);
}

/** Serre les mots d'une ligne trop pleine ; écarte ceux d'une ligne qui en prendrait un de plus, ou la coupe. */
function recaler(zone: HTMLElement, coupe: Coupe, suivante: Coupe | undefined, long: boolean) {
  const memes = (a: number, b: number) => Math.abs(hauteur(zone, a) - hauteur(zone, b)) < 3;
  const pleine = () => memes(coupe.debut, coupe.fin - 1);
  const juste = () => pleine() && (!suivante || !memes(coupe.fin - 1, suivante.debut));
  if (juste()) return false;
  const deborde = !pleine();
  const trouve = (deborde ? SERRER : long ? ECARTER : []).some((essai) => {
    espacer(zone, coupe, essai);
    return juste();
  });
  if (trouve) return true;
  espacer(zone, coupe, 0);
  if (deborde || getComputedStyle(zone).textAlign === "justify") return false;
  rompre(zone, coupe);
  return true;
}

const LONGS = ["texte", "puces"];

/** Retrouve les coupures de ligne du fichier et rend les textes qu'il a fallu ajuster. */
export function recouper(feuille: HTMLElement, cibles: Cible[], surLieu: boolean): Reprise[] {
  return cibles
    .filter(({ role }) => role !== "coordonnees")
    .flatMap((cible) => {
      const zones = trouver(feuille, cible, surLieu).zones as HTMLElement[];
      return cible.paragraphes.flatMap((paragraphe, rang) => {
        const zone = zones[rang];
        const coupes = zone && reperer(zone.textContent ?? "", paragraphe);
        const change = coupes?.map((coupe, i) => recaler(zone, coupe, coupes[i + 1], LONGS.includes(cible.role)));
        return change?.some(Boolean) ? [{ champ: cible.champ, rang, texte: relire(zone).replaceAll(` ${RETOUR}`, RETOUR) }] : [];
      });
    });
}
