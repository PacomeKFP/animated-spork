import type { Suivi } from "@/import/blocs";
import type { Poses } from "@/import/flux";
import { contenu, type Icone, type Ligne, mediane } from "@/import/lignes";
import type { Illustration } from "@/import/mesures";

type Illustree = Ligne & { icone: Icone };
type Paire = { ligne: Illustree; vue: Illustration };

const arrondir = (valeur: number, pas = 100) => Math.round(valeur * pas) / pas;
const debutDe = ({ morceaux, x }: Ligne) => morceaux.find(({ icones }) => !icones)?.x ?? x;
const lignesDe = ({ cible }: Suivi) => cible.paragraphes.map(([ligne]) => ligne);
const enRangees = (lignes: Ligne[]) => [...Map.groupBy(lignes, ({ y }) => Math.round(y)).values()];
const blancs = (lignes: Ligne[]) => enRangees(lignes).flatMap((rangee) => rangee.slice(1).map((ligne, rang) => (ligne.icone?.x ?? ligne.x) - rangee[rang].fin));

/** Première approche : blanc entre deux coordonnées, hauteur des rangées et taille des icônes. */
export function disposer(suivi: Suivi, separateur: string) {
  const [{ lettre }, lignes] = [suivi, lignesDe(suivi)];
  const [ecarts, rangees] = [blancs(lignes), enRangees(lignes)];
  if (separateur === "espace" && ecarts.length) lettre.entre = arrondir(mediane(ecarts));
  const pas = rangees.slice(1).map(([ligne], rang) => ligne.y - rangees[rang][0].y);
  if (pas.length) lettre.interligne = arrondir(mediane(pas) / (lettre.taille as number), 1000);
  const [premiere] = lignes.filter((ligne): ligne is Illustree => !!ligne.icone);
  if (premiere) lettre.puce = { x: debutDe(premiere) - premiere.icone.x - premiere.icone.l, y: 0, taille: premiere.icone.h, couleur: premiere.icone.couleur };
}

/** Une icône ne remplit pas tout son cadre : on règle le cadre pour que le dessin ait la taille et la place voulues. */
function ajusterIcones({ lettre }: Suivi, paires: Paire[]) {
  if (!paires.length || !lettre.puce) return;
  const moyenne = (mesure: (paire: Paire) => number) => mediane(paires.map(mesure));
  const echelle = moyenne(({ ligne, vue }) => Math.max(ligne.icone.h, ligne.icone.l) / Math.max(vue.encre.h, vue.encre.l));
  Object.assign(lettre.puce, {
    taille: arrondir((lettre.puce.taille as number) * echelle),
    x: arrondir(
      moyenne(({ ligne, vue }) => debutDe(ligne) - ligne.icone.x - ligne.icone.l - (vue.cadre.x + vue.cadre.l - vue.encre.x - vue.encre.l) * echelle),
    ),
    y: arrondir(moyenne(({ ligne, vue }) => ligne.y - ligne.icone.y - ligne.icone.h - (vue.cadre.y + vue.cadre.h - vue.encre.y - vue.encre.h) * echelle)),
  });
}

/** Seconde approche, une fois les coordonnées affichées : largeur des textes et dessin des icônes. */
export function serrer(suivi: Suivi, poses: Poses) {
  const [{ lettre, cible }, lignes] = [suivi, lignesDe(suivi)];
  const affichees = poses.get(cible.champ)?.paragraphes ?? [];
  const manques = lignes.flatMap((ligne, rang) => {
    const [vue] = affichees[rang]?.rangs ?? [];
    return vue ? [(ligne.fin - debutDe(ligne) - (vue.fin - vue.x)) / contenu(ligne).trim().length / (lettre.taille as number)] : [];
  });
  lettre.approche = arrondir((lettre.approche ?? 0) + mediane(manques), 10_000);
  const paires = lignes.flatMap((ligne, rang) => {
    const vue = affichees[rang]?.icone;
    return ligne.icone && vue ? [{ ligne: ligne as Illustree, vue }] : [];
  });
  ajusterIcones(suivi, paires);
}

/** Troisième approche : la première coordonnée retrouve sa place, icône comprise. */
export function recentrer({ cible, lettre }: Suivi, poses: Poses) {
  const [[ligne], vue] = [cible.paragraphes[0], poses.get(cible.champ)?.paragraphes[0]];
  const manque = vue ? (ligne.icone?.x ?? ligne.x) - (vue.icone?.encre.x ?? vue.gauche) : 0;
  if (Math.abs(manque) > 0.3) lettre.dx = arrondir(manque);
}
