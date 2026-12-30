import type { Suivi } from "@/import/blocs";
import type { Poses } from "@/import/flux";
import { contenu, type Ligne, mediane } from "@/import/lignes";
import type { Rang } from "@/import/mesures";

const arrondir = (valeur: number, pas = 100) => Math.round(valeur * pas) / pas;

/** Écart entre deux paragraphes d'un même texte, ou entre deux textes sur la même ligne. */
export function ecarter({ cible, lettre }: Suivi, poses: Poses) {
  const [pose, lignes] = [poses.get(cible.champ), cible.paragraphes.map(([ligne]) => ligne)];
  if (!pose || lignes.length < 2) return;
  const cote = lignes.slice(1).filter((ligne, rang) => Math.abs(ligne.y - lignes[rang].y) < 2);
  if (cote.length) {
    lettre.entre = arrondir(mediane(cote.map((ligne) => ligne.x - (lignes[lignes.indexOf(ligne) - 1].fin as number))));
    return;
  }
  const affichees = pose.paragraphes.map(({ rangs }) => rangs[0]?.y ?? 0);
  const manques = lignes.slice(1).map((ligne, rang) => ligne.y - lignes[rang].y - (affichees[rang + 1] - affichees[rang]));
  lettre.entre = arrondir((lettre.entre ?? 0) + mediane(manques));
}

/** Compare la largeur des lignes à celle du fichier, là où rien ne les étire, pour ajuster l'écart entre les lettres. */
export function etirer(suivis: Suivi[], poses: Poses) {
  const manques = suivis.flatMap(({ cible, lettre }) =>
    cible.paragraphes.flatMap((paragraphe, rang) => {
      const [ligne, rangs] = [paragraphe.at(-1) as Ligne, poses.get(cible.champ)?.paragraphes[rang]?.rangs];
      const [affichee, lettres] = [rangs?.at(-1), contenu(ligne).length];
      if (rangs?.length !== paragraphe.length || affichee?.mot !== contenu(ligne).trim().split(/\s/)[0] || lettres < 6) return [];
      return [(ligne.fin - ligne.x - (affichee.fin - affichee.x)) / lettres / (lettre.taille as number)];
    }),
  );
  if (manques.length) for (const { lettre } of suivis) lettre.approche = arrondir((lettre.approche ?? 0) + mediane(manques), 10_000);
}

type Pose = NonNullable<ReturnType<Poses["get"]>>;

/** Décale les dates jusqu'au bord où le fichier les pose. */
function decaler({ cible, lettre }: Suivi, { rangs: [affichee] }: Pose["paragraphes"][number], aGauche: boolean) {
  const [ligne] = cible.paragraphes.flat();
  const manque = aGauche ? ligne.x - affichee.x : ligne.fin - affichee.fin;
  if (Math.abs(manque) > 0.3) lettre.dx = arrondir((lettre.dx ?? 0) + manque);
}

/** Retrait d'un texte par rapport à son bloc : vers la droite il devient une marge, vers la gauche un décalage. */
function reculer({ lettre }: Suivi, lignes: Ligne[], gauche: number) {
  const enLigne = lignes.length > 1 && lignes.every(({ y }) => Math.abs(y - lignes[0].y) < 2);
  const ecart = (enLigne ? lignes[0].x : mediane(lignes.map(({ x }) => x))) - gauche;
  if (ecart > 0.2) lettre.retrait = arrondir(ecart);
  if (ecart < -0.2) lettre.dx = arrondir(ecart);
}

/** Écart entre un titre et son trait. */
function souligner({ lettre }: Suivi, { filet, y }: Ligne, { bas, paragraphes: [{ rangs }] }: Pose) {
  if (filet) lettre.ecart = Math.max(0, arrondir(filet.y - filet.epais / 2 - y - (bas - filet.epais - (rangs.at(-1) as Rang).y)));
}

function poserPuce({ lettre }: Suivi, lignes: Ligne[], { rangs, haut, gauche }: Pose["paragraphes"][number]) {
  const listee = lignes.find(({ puce }) => puce);
  if (!listee?.puce || !lettre.puce) return;
  const { x, y, taille } = listee.puce;
  Object.assign(lettre.puce, { x: arrondir(x - taille / 2 - gauche), y: arrondir(rangs[0].y - haut + y - listee.y - taille / 2) });
}

/** Retrait à gauche, place de la puce et décalage des dates. */
export function placer(suivi: Suivi, poses: Poses, datesAGauche: boolean) {
  const { cible, lettre } = suivi;
  const pose = poses.get(cible.champ);
  const [premier] = pose?.paragraphes ?? [];
  if (!pose || !premier?.rangs.length || cible.role === "coordonnees") return;
  const lignes = cible.paragraphes.flat();
  if (cible.role === "dates") decaler(suivi, premier, datesAGauche);
  else if (lettre.aligne === "gauche" || lettre.aligne === "justifie") reculer(suivi, lignes, premier.gauche);
  souligner(suivi, lignes.at(-1) as Ligne, pose);
  poserPuce(suivi, lignes, premier);
}

/** Les dates suivent leur ligne ; il ne reste qu'un petit écart de hauteur quand le fichier ne les aligne pas. */
export function rehausser({ cible, lettre }: Suivi, poses: Poses) {
  const place = poses.get(cible.champ)?.paragraphes[0]?.rangs[0];
  const manque = place ? cible.paragraphes[0][0].y - place.y : 0;
  if (Math.abs(manque) > 0.5) lettre.dy = arrondir((lettre.dy ?? 0) + manque);
}
